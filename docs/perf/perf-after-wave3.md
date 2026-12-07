# Perf sau Đợt 3 (2026-11-26): CPU, nhàn rỗi, chống sập

Môi trường: bản **production** (`next build` + `next start`, 127.0.0.1:3191), RTX 3050, Chromium 1247 `--use-angle=d3d11`, màn ~144 Hz. Cùng 6 cảnh như Đợt 1, chờ 25 s, đo 6 s.
Script đo: `D:\tmp\pwcheck\perf3.js` (bản sao `perf2.js`, chỉ thêm biến `Q` và ghi vào `docs/perf/wave3/`). Script phụ: `breakdown.js` (tách chi phí), `prof.js` (CPU profile theo chunk), `idle.js` (render/s khi đứng yên, kéo, bay; GPU; vòng Sao Thổ 404), `fly.js` (bấm MOON/ISS/JWST), `dpr2.js` (kéo 6 s ở DPR2).
Số thô: `docs/perf/wave3/raw-*.json`. Ảnh: `docs/perf/wave3/shot-*.png`.

"Trước" có hai nguồn:
- **Đợt 1 sau** = `docs/perf/wave1/raw-after.json` (bản Đợt 1, cùng script).
- **old** = cùng bản build Đợt 3 nhưng bật cờ đo tạm `?w3old=1`: `frameloop="always"`, không có IdleFrameDriver, nhãn cập nhật mỗi khung, không bỏ nhãn ngoài frustum. Cờ này đã **xoá khỏi code** sau khi đo.

Lưu ý: cột "FPS" của script là tốc độ `requestAnimationFrame` của trang, không phải số lần vẽ 3D. Ở Đợt 3 canvas 3D cố ý vẽ ít hơn khi đứng yên. Số lần vẽ 3D đo riêng ở bảng 2.

## 1. Đo trước: tách chi phí useFrame (Live2D bị chặn để chỉ thấy phần 3D)

`raw-breakdown.json`. Đơn vị ms/giây. "rAF" = tổng thời gian mọi callback rAF (gồm useFrame + render three + drei `<Html>`). Các cột còn lại = timer tạm đặt trong từng useFrame.

| Cảnh 720p | Chế độ | Script tổng | rAF | Thực thể (vị trí quỹ đạo) | Nhãn | LOD | Quỹ đạo vệ tinh |
|---|---|---|---|---|---|---|---|
| Hệ mặt trời | old | 137 | 127 | 4.3 | 4.6 | 0.3 | 0.2 |
| Hệ mặt trời | mới | 57 | 44 | 1.0 | 0.9 | 0.1 | 0.0 |
| ISS | old | 206 | 192 | 5.9 | 7.4 | 0.5 | 0.6 |
| ISS | mới | 53 | 40 | 1.1 | 0.8 | 0.2 | 0.3 |
| Sao Mộc | old | 229 | 219 | 5.0 | 5.4 | 0.4 | 0.3 |
| Sao Mộc | mới | 59 | 45 | 0.9 | 1.0 | 0.1 | 0.1 |

Kết luận đo: code nhãn/thực thể/quỹ đạo của app chỉ tốn ~5-13 ms/s. Phần lớn chi phí 3D là **số khung vẽ** (render three + drei `<Html>` cập nhật mỗi khung). Vì vậy #8 (vẽ ít khi đứng yên) giúp nhiều nhất, #6 giúp nhỏ.
CPU profile (`prof.js`) trước khi sửa Live2D: chunk Live2D/Pixi (`live2dcubismcore` + `9fe7cd06` + `2343`) chiếm ~120-170 ms/s, avatar vẽ **290 lần/giây** trên canvas 148x188. Đây là khoản JS lớn nhất còn lại của trang.

## 2. Bảng trước / sau

### Script JS (CDP `ScriptDuration`, ms/giây, trang đầy đủ, có Live2D)

| Cảnh | Đợt 1 sau | old | **Đợt 3 cuối** | Task ms/s (Đợt 1 → cuối) |
|---|---|---|---|---|
| Hệ mặt trời 720p | 341 | 314 | **102** | 528 → 224 |
| ISS 720p | 333 | 320 | **88** | 521 → 192 |
| Juno 720p | 78 ¹ | 333 | **83** | 186 → 194 |
| Sao Mộc 720p | 336 | 362 | **86** | 510 → 195 |
| Hệ mặt trời 1080p DPR2 | 260 | 248 | **111** | 420 → 212 |
| ISS 1080p DPR2 | 240 | 274 | **108** | 372 → 244 |

¹ Lần đo Juno Đợt 1 là lần chạy lại khi Live2D không tải được, nên thấp bất thường.
**Mục tiêu < 150 ms/s ở 720p: đạt (83-102).** Trung gian (chỉ có #6/#8, chưa giới hạn Live2D): 200-258 ms/s. Phần còn lại đến từ việc giới hạn Live2D ở 30 FPS (xem mục 3).

### Khung hình (rAF trang) và độ phân giải, `raw-final.json`

| Cảnh | FPS Đợt 1 → cuối | p95 ms Đợt 1 → cuối | p99 ms Đợt 1 → cuối | Canvas cuối |
|---|---|---|---|---|
| Hệ mặt trời 720p | 133 → 141 | 11.7 → 9.9 | 15.7 → 12.5 | 1280x664 |
| ISS 720p | 137 → 144 | 10.2 → 9.0 | 12.4 → 10.7 | 1280x664 |
| Juno 720p | 140 → 143 | 9.2 → 9.0 | 13.6 → 10.6 | 1280x664 |
| Sao Mộc 720p | 132 → 144 | 12.0 → 8.8 | 15.2 → 9.7 | 1280x664 |
| Hệ mặt trời 1080p DPR2 | 115 → 138 | 12.8 → 9.1 | 15.8 → 12.0 | 2880x1536 (dpr 1.5) |
| ISS 1080p DPR2 | 86 → 136 | 17.0 → 11.1 | 20.7 → 17.5 | 2880x1536 (dpr 1.5) |

### Số lần vẽ canvas 3D mỗi giây (`raw-idle.json`, `fly.js`, `dpr2.js`)

| Tình huống | old (always) | Đợt 3 |
|---|---|---|
| Đứng yên, hệ mặt trời | 134-142 | **29-30** |
| Đứng yên, ISS | 113-144 | **30-31** |
| Kéo xoay camera 720p | 134-142 | **125-141** |
| Kéo xoay camera ISS 1080p DPR2 | (Đợt 1: 86 FPS) | **89** |
| Bấm ISS (camera bay) | 92-144 | **106-148** trong lúc bay, rồi về 30 |
| Bấm JWST | 134-146 | **138-146** ~1.5 s, rồi về 30 |
| Live2D avatar (canvas nhỏ) | 290 | **59** |

GPU khi đứng yên (`nvidia-smi`): 0-1% và ~11.3-12 W ở cả hai chế độ, xung 1492 MHz như nhau. RTX 3050 đã ở mức thấp nên `nvidia-smi` không phân biệt được. Bằng chứng chính là số lần vẽ: **140 → 30 lần/giây (−79%)**. Mục tiêu "idle < 5% GPU" đạt theo số đo, nhưng số đo này không nhạy.

## 3. Từng sửa

| # | Việc | Kết quả |
|---|---|---|
| 6 | Gộp mọi `useFrame` của nhãn thực thể (`ShowcaseEntityNametag`) thành **một vòng** trong `ShowcaseEntityLayer` (registry ref). Chạy **24 Hz**. Nhãn ngoài frustum bị ẩn và bỏ qua phần tính (trừ nhãn đang chọn). Va chạm nhãn reset một lần mỗi tick. | Giữ. Code nhãn 4.6-7.4 → 0.8-1.0 ms/s. Lãi nhỏ vì nhãn vốn rẻ. Vị trí nhãn vẫn mượt vì drei `<Html>` tự đặt vị trí mỗi khung; vòng 24 Hz chỉ đổi độ mờ/ẩn. |
| 8 | `frameloop="demand"` + `IdleFrameDriver` (ShowcaseScene). (a) Trong useFrame: camera đổi vị trí/hướng thì `invalidate()` ngay. (b) Chuột/chạm/phím trên canvas và mọi thay đổi store showcase thì coi là đang tương tác. (c) Vòng rAF: đang tương tác thì vẽ mỗi khung; đứng yên > 1.5 s thì ~30 Hz. | Giữ. Thời gian quỹ đạo chạy bằng `delta`, nên vẫn đúng tốc độ, chỉ thưa khung. **Không có lúc hình đứng**: luôn ≥ 28 lần/giây. Hai lỗi tìm thấy khi kiểm và đã sửa: (1) bắt camera đổi bằng `matrixWorld` ngoài vòng R3F bị chậm một nhịp; (2) xin 1 khung mỗi rAF chỉ cho ~72/s khi tương tác, nay xin 2 khung → 126-148/s. |
| 8b | `PerformanceMonitor` (Đợt 1) đọc 30 Hz lúc đứng yên là "chậm" và hạ DPR2 về 1.05 (mờ hơn). | **Sửa**: chỉ hạ DPR khi đã vẽ đủ tốc độ liên tục > 3 s; tăng thì luôn được; bước 0.25. Sau sửa giữ 2880x1536 (dpr 1.5) khi đứng yên và khi kéo 6 s. |
| Chống sập | `AssetBoundary` (error boundary nhỏ, file mới) bọc: từng hàng thực thể trong `ShowcaseEntityLayer`, Mặt Trời, từng hành tinh, và riêng vòng hành tinh (`PlanetRing`). Vật lỗi thì ẩn, ghi `console.warn`. | Giữ. Thử chặn `8k_saturn_ring_alpha.png` (trả 404): lỗi "Could not load ... 8k_saturn_ring_alpha.png" vẫn ghi ra console, nhưng **trang không sập** (không có "Đã xảy ra lỗi"), cảnh vẫn vẽ 30 lần/giây (`shot-saturn-ring-404.png`). |
| Ngoài danh sách | Live2D avatar: `app.ticker.maxFPS = 30` và `PIXI.Ticker.shared.maxFPS = 30` (`Live2DAvatar.tsx`). | Giữ. Đây là việc cần để đạt mục tiêu JS < 150: script 200-258 → 83-111 ms/s. Avatar nhỏ ở góc nên 30 FPS vẫn mượt khi nhìn ảnh; chưa xem chuyển động bằng mắt. Không đổi cách tải (vẫn tải trên /explore). |

Không có sửa nào phải hoàn lại. Không đụng texture/S3/CDN, không chạy `aws s3 cp`, không commit.

## 4. Kiểm

- `npx tsc --noEmit`: sạch. `npx next build`: qua. `/explore` 37.1 kB / 944 kB first load (như Đợt 1).
- Console /explore: cùng tập lỗi như Đợt 1 (gtag bị CSP chặn, `ERR_CONNECTION_REFUSED` tới API, Geolocation, script cubism CDN bị CSP chặn). Không có lỗi mới. Chỉ khi texture lỗi mới có thêm `console.warn` từ `AssetBoundary`.
- Bay camera: bấm MOON / ISS / JWST trong panel, kéo xoay 720p và DPR2. Hình chạy đủ khung khi bay/kéo, rồi về 30 Hz. Ảnh `shot-new-fly-*.png`.
- **Tốc độ thời gian**: /explore **không có nút đổi tốc độ** (`motionScale = 1` cố định trong `ShowcaseScene`). Không thử được trên UI. Chỉ kiểm được quỹ đạo vẫn chạy khi đứng yên (30 Hz) và khi tương tác.
- Sẵn có, không do Đợt 3: bấm JWST thì khung nhìn chỉ có sao, không thấy tàu (giống hệt ở chế độ old, `shot-old-fly-JWST.png`).
- Server 3191 đã tắt. Code đo tạm (`?w3old=1`, timer `__ft`) đã xoá; grep `W3TMP|__ft|__W3OLD` = 0.

## 5. File đã đổi

- `client/src/components/3d/showcase/ShowcaseScene.tsx`: `frameloop="demand"`, `IdleFrameDriver`, sửa `PerformanceMonitor`, bọc `AssetBoundary` cho Mặt Trời/hành tinh.
- `client/src/components/3d/showcase/ShowcaseEntityLayer.tsx`: vòng nhãn chung 24 Hz + bỏ nhãn ngoài frustum, bọc `AssetBoundary` từng thực thể.
- `client/src/components/3d/AssetBoundary.tsx` (mới).
- `client/src/components/3d/planetBodies.tsx`: `PlanetRing` bọc `AssetBoundary`.
- `client/src/features/agent/ui/Live2DAvatar.tsx`: giới hạn ticker 30 FPS.

## 6. Chưa kiểm / rủi ro

- Máy yếu (Intel UHD): chưa đo. Việc hạ DPR khi thật sự chậm chỉ suy ra từ code, chưa thử.
- Lúc đứng yên, vật chuyển động (quỹ đạo, tự quay) chạy 30 Hz thay vì 144 Hz. Không thấy giật trên ảnh, nhưng chưa xem bằng mắt trên màn thật.
- Chưa có test tự động cho `IdleFrameDriver`/`AssetBoundary` (thư mục 3D không có test sẵn).
