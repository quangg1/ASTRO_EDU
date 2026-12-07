# Perf sau Đợt 2 (2026-11-26): texture hành tinh sang KTX2, nạp theo khoảng cách

Môi trường: bản production (`next build` + `next start`, build tách vào `client/.tmp/next-*` để không đè `.next` của worker khác), RTX 3050, Chromium 1247 `--use-angle=d3d11`, màn ~144 Hz. Script đo: `D:\tmp\pwcheck\perf4.js` (bản sao `perf3.js`, thêm: đếm VRAM qua `texStorage2D`/`deleteTexture`, danh sách request texture, lỗi console, route giả lập S3). Sáu cảnh như Đợt 3, chờ 25 s, đo 6 s. Số thô: `docs/perf/wave2/raw-{base,fallback,ktx2}.json`, ảnh `shot-*.png`.

Ba trạng thái:
- **base** = code trước Đợt 2 (còn `Preload all`, `TextureLoader` JPG).
- **fallback** = code mới, S3 chưa có file ktx2 (manifest 404 → JPG, đúng như hôm nay).
- **ktx2** = code mới, Playwright route phục vụ `ktx2-manifest.json` và file `.ktx2` từ `D:\galaxies\tmp-ktx2\out` (giả lập S3 sau khi upload).

## 1. Bảng trước / sau (trung bình 6 cảnh)

| Chỉ số | base | fallback (chưa upload) | ktx2 (đã upload) |
|---|---|---|---|
| VRAM texture đang giữ cuối cảnh (MB) ¹ | 312 | 327 | **18** |
| VRAM cảnh Hệ Mặt Trời 720p (MB) | 468 | 427 | **7** |
| VRAM cảnh ISS 720p, Trái Đất gần (MB) | 383 | 341 | **91** |
| Thời gian tới khi thấy canvas (ms) | 488 | 506 | 496 |
| FPS trang (rAF) | 143.6 | 141.7 | 143.5 |
| p95 khung (ms) | 9.4 | 10.0 | 9.4 |
| Script JS (ms/s) | 99.5 | 97.0 | 102.5 |
| ISS 1080p DPR2, FPS | 143 | 131 | 144 |

¹ Đo bằng chặn `texStorage2D` (kích thước cấp phát gồm mip) trừ `deleteTexture`. Số `texImage2D` cũ của script (~502 MB) không còn phản ánh VRAM vì three dùng `texStorage2D`; xem `texUploadMB` trong json nếu cần so với báo cáo cũ. HUD `?perf=1` chỉ có số lượng texture (`tex`), không có MB: base 1-3, ktx2 0-2. Mỗi cảnh chỉ nạp những hành tinh đang hiện, nên VRAM từng cảnh khác nhau (cảnh Juno/ISS DPR2 không có hành tinh nào hiện: 0-42 MB).

Thời gian tải mạng (cùng file, trình duyệt cục bộ): tải đầu giảm vì chỉ cần bản thấp trước.

| Texture | JPG hiện tại | ktx2 thấp (tải đầu) | ktx2 cao (khi gần) |
|---|---|---|---|
| Earth daymap | 4.4 MB | 1.1 MB | 14.2 MB |
| Mercury | 14.3 MB | 2.1 MB | 32.7 MB |
| Sun | 3.5 MB | 0.6 MB | 8.5 MB |

Bản cao tải nặng hơn JPG (UASTC + zstd) nhưng chỉ tải khi camera gần. VRAM mỗi bản cao: Earth/Mercury 8k ~43 MB (JPG: ~178 MB gồm mip).

## 2. Kiểm hành vi

- **Dự phòng**: không có manifest (404) → mọi texture dùng JPG như cũ; cảnh vẫn hiện (`shot-fallback-*.png`, `shot-v-fallback-*.png`). Chỉ thêm 1 dòng console `404 ... ktx2-manifest.json` (thông báo mạng của trình duyệt, không phải lỗi JS). Console còn lại giống base (12 dòng cũ: gtag/CSP, kết nối API, Geolocation).
- **Có ktx2**: request `8k_sun.lo.ktx2`, `8k_mercury.lo.ktx2`, `8k_earth_daymap.lo.ktx2`; vào cảnh ISS (Trái Đất lớn trên màn) tự tải `8k_earth_daymap.ktx2`, `8k_sun.ktx2` (`lod.js`).
- **Giải phóng**: ISS gần Trái Đất VRAM 45.3 MB; bấm MOON bay đi, 3 s sau còn 2.7 MB (bản cao đã `dispose`, bản thấp giữ lại, không đổi hình về trắng). Bản cao chỉ được thay vào sau khi tải xong, bản thấp hiện trong lúc chờ.
- **Hướng ảnh**: giải nén `8k_earth_daymap.lo.ktx2` cho ảnh thẳng (Bắc ở trên); mã lật UV cho texture nén (`repeat.y=-1`). Ảnh ISS (`shot-lod-far.png`) thấy bờ biển Nam Mỹ đúng hướng.
- `npx tsc --noEmit`: sạch. `next build`: qua (Compiled successfully). Không commit, không ghi S3.

## 3. Đã đổi

- `client/src/features/content3d/earth/lib/planetTextureQuality.ts`: loader KTX2 + dự phòng JPG qua manifest, `useDistanceGlobeTexture` (Suspense như `useLoader`), logic ngưỡng gần/xa có trễ (nạp khi ~0.9 texel/pixel, bỏ khi dưới 0.6 lần ngưỡng).
- `client/src/features/content3d/showcase/lib/gltfAssetCache.ts`: `getKtx2Loader(gl)` dùng chung.
- `client/src/components/3d/showcase/ShowcaseDiffuseGlobe.tsx`: diffuse nạp bản thấp, đổi sang bản cao khi gần; `loadShowcaseDiffuseTexture` nhận thêm `variant` (mặc định `hi`, giữ tương thích).
- `client/src/components/3d/planetBodies.tsx` (ngoài danh sách bạn giao, bắt buộc vì Mặt Trời/hành tinh nạp ở đây): đổi `useLoader` sang `useDistanceGlobeTexture`.
- `client/src/components/3d/showcase/ShowcaseScene.tsx`: bỏ `<Preload all />` và import `Preload`.
- `.gitignore`: thêm `/tmp-ktx2/`.

## 4. File ktx2 (UASTC, mipmap đầy đủ, sRGB)

Thư mục: `D:\galaxies\tmp-ktx2\out\` (công cụ: `toktx` 4.4.2, `--encode uastc --uastc_quality 2 --zcmp 18 --genmipmap`). Bản thấp: 2048x1024 (nguồn 8k) hoặc 1024x512 (nguồn 4k: jupiter, saturn, sun).

| File (đường dẫn tuyệt đối) | MB |
|---|---|
| `D:\galaxies\tmp-ktx2\out\8k_earth_clouds.ktx2` | 28.4 |
| `D:\galaxies\tmp-ktx2\out\8k_earth_clouds.lo.ktx2` | 2.0 |
| `D:\galaxies\tmp-ktx2\out\8k_earth_daymap.ktx2` | 14.2 |
| `D:\galaxies\tmp-ktx2\out\8k_earth_daymap.lo.ktx2` | 1.1 |
| `D:\galaxies\tmp-ktx2\out\8k_earth_nightmap.ktx2` | 5.9 |
| `D:\galaxies\tmp-ktx2\out\8k_earth_nightmap.lo.ktx2` | 0.7 |
| `D:\galaxies\tmp-ktx2\out\8k_jupiter.ktx2` | 8.6 |
| `D:\galaxies\tmp-ktx2\out\8k_jupiter.lo.ktx2` | 0.6 |
| `D:\galaxies\tmp-ktx2\out\8k_mars.ktx2` | 33.5 |
| `D:\galaxies\tmp-ktx2\out\8k_mars.lo.ktx2` | 2.3 |
| `D:\galaxies\tmp-ktx2\out\8k_mercury.ktx2` | 32.7 |
| `D:\galaxies\tmp-ktx2\out\8k_mercury.lo.ktx2` | 2.1 |
| `D:\galaxies\tmp-ktx2\out\8k_moon.ktx2` | 35.8 |
| `D:\galaxies\tmp-ktx2\out\8k_moon.lo.ktx2` | 2.3 |
| `D:\galaxies\tmp-ktx2\out\8k_saturn.ktx2` | 4.5 |
| `D:\galaxies\tmp-ktx2\out\8k_saturn.lo.ktx2` | 0.4 |
| `D:\galaxies\tmp-ktx2\out\8k_sun.ktx2` | 8.5 |
| `D:\galaxies\tmp-ktx2\out\8k_sun.lo.ktx2` | 0.6 |
| `D:\galaxies\tmp-ktx2\out\8k_venus_surface.ktx2` | 34.9 |
| `D:\galaxies\tmp-ktx2\out\8k_venus_surface.lo.ktx2` | 2.2 |
| `D:\galaxies\tmp-ktx2\out\ktx2-manifest.json` | nhỏ |

Cạnh file JPG gốc, cùng thư mục `textures/` (key mới, không trùng 8k cũ).

## 5. Lệnh upload (bạn tự dán, PowerShell)

Chỉ tạo key mới (`*.ktx2`, `*.lo.ktx2`, `ktx2-manifest.json`); không đụng `8k_*.jpg`. Upload manifest **sau cùng**: app chỉ dùng ktx2 khi manifest có.

```powershell
$b = 's3://astro-edu-media/textures'
Get-ChildItem D:\galaxies\tmp-ktx2\out\*.ktx2 | ForEach-Object {
  aws s3 cp $_.FullName "$b/$($_.Name)" --content-type application/octet-stream --cache-control "public, max-age=31536000"
}
aws s3 cp D:\galaxies\tmp-ktx2\out\ktx2-manifest.json "$b/ktx2-manifest.json" --content-type application/json --cache-control "no-cache"
```

Hoàn tác: `aws s3 rm $b/ktx2-manifest.json` là đủ, app tự về JPG. Kiểm sau upload: mở `https://astro-edu-media.s3.ap-southeast-1.amazonaws.com/textures/ktx2-manifest.json` phải trả 200. Bucket cần CORS GET cho origin của app (như các JPG hiện nay); nếu thiếu, ktx2 lỗi và app tự dùng JPG.

## 6. Chưa kiểm / rủi ro

- Chưa kiểm trên S3 thật (chỉ route giả lập). CORS/Content-Type thật chưa thử.
- Không có bản trung gian 4k: bản thấp 2k nhảy thẳng lên 8k. Người dùng chưa xem bằng mắt khoảnh khắc đổi bản; ảnh chụp không thấy nháy, bản thấp luôn hiện tới khi bản cao tải xong.
- Màu: UASTC quality 2 chưa so ảnh từng hành tinh bằng mắt, chỉ Earth (ảnh giải nén) và ISS/Earth trong cảnh.
- Tải bản cao nặng hơn JPG (Mercury 32.7 MB so với 14.3 MB). Nếu băng thông quan trọng hơn VRAM, có thể bỏ `*.ktx2` bản cao của Mercury/Moon/Mars/Venus khỏi upload (app giữ bản thấp ở xa, vẫn nạp JPG khi lỗi... lưu ý: thiếu bản cao thì ktx2 hi lỗi, mã ghi `console.warn` và giữ bản thấp).
- Texture từ CMS (`/textures/nasa/*_nasa.jpg`, mặt trăng) chưa chuyển ktx2; vẫn JPG.
- Ring Sao Thổ (png) và normal/specular giữ nguyên.
- Cảnh Juno/ISS DPR2 trong lần đo không hiện hành tinh nào nên VRAM ~0, không so được giữa các trạng thái.
