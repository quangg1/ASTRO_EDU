# Audit hiệu năng 3D – D:\galaxies (2026-11-26)

Phạm vi: chỉ đo, đọc code, nghiên cứu. **Không sửa code app.**

## 0. Môi trường đo
- GPU thật: **NVIDIA GeForce RTX 3050 6GB Laptop** (+ Intel UHD). Chromium 1247 chạy `--use-angle=d3d11` (không swiftshader). Màn hình/rAF ~144 Hz.
- `next dev` (127.0.0.1:3190), **chế độ dev** (JS chưa minify). Catalog lấy từ `showcaseCatalogBundle.json` (chặn request `/showcase-catalog`).
- Mỗi cảnh: chờ 25 s cho camera bay tới nơi, rồi đo 6 s. Script: `D:\tmp\pwcheck\perf.js`. Số thô: `raw-metrics.json`. Ảnh: `shot-*.png` (cùng thư mục).
- Stack: three 0.160, @react-three/fiber 8.15, drei 9.96, Next 14.2. Một `<Canvas>` trong `client/src/components/3d/showcase/ShowcaseScene.tsx:472`.
- Hạn chế đo: `renderer.info` không lấy được (không tìm ra store R3F qua fiber). Thay bằng hook trực tiếp `drawElements/drawArrays/texImage2D` của WebGL (đếm draw call, tam giác; texture = w×h×4, **chưa tính mipmap** nên thực tế cao hơn ~33%). Số tam giác chỉ tính mode TRIANGLES (không tính points/lines).

## 1. Bảng số đo (trước khi tối ưu)

### 1280×720, DPR 1 (canvas 1280×664)
| Cảnh | FPS | p50 ms | p95 ms | p99 ms | max ms | Draw call/khung | Tam giác/khung | JS script ms/giây | Heap JS MB |
|---|---|---|---|---|---|---|---|---|---|
| Hệ mặt trời (mặc định) | 134 | 7.1 | 11.4 | 15.3 | 21.4 | 60 | 27 983 | 459 | 258 |
| ISS (`sc-iss`) | 127 | 7.3 | 12.6 | 16.8 | 20.0 | 66 | 34 499 | 611 | 247 |
| Juno (`sc-juno`) | 134 | 7.1 | 10.9 | 13.3 | 18.8 | 72 | 32 625 | 327 | 305 |
| Sao Mộc | 126 | 7.3 | 13.0 | 17.3 | 20.1 | 74 | 38 608 | 513 | 261 |

### 1920×1080 viewport, DPR 2 (canvas 3840×2048, tương đương màn 4K/retina)
| Cảnh | FPS | p50 ms | p95 ms | p99 ms | max ms | Draw call | Tam giác |
|---|---|---|---|---|---|---|---|
| Hệ mặt trời | **45** | 19.6 | 47.5 | 53.2 | 59.0 | 64 | 28 015 |
| ISS | **32** | 26.7 | 82.4 | 90.7 | 92.4 | 64 | 34 337 |

### Tải trang (cùng mọi cảnh)
| Chỉ số | Giá trị |
|---|---|
| Canvas xuất hiện sau điều hướng | 2.1–2.6 s (khi server dev đã nóng; lần đầu compile > 120 s timeout) |
| `load` event | 1.6–2.1 s |
| Dữ liệu texture upload lên GPU (ước tính, chưa mip) | **502 MB**, giống hệt ở mọi cảnh |
| Transfer JS dev | ~16 MB nén / 72.7 MB giải nén (`page.js` 32 MB, `layout.js` 30 MB: do dev mode) |
| DOM | 242–291 phần tử, ~20 nhãn |
| Texture lớn trên S3 (HEAD) | `8k_earth_daymap.jpg` 4.35 MB, `8k_sun.jpg` 3.53 MB, `2k_uranus.jpg` 0.07 MB |
| Cache-Control / CDN trên S3 | **trống** (không có header cache, không có CDN) |

## 2. Top nút thắt (từ số đo)

1. **Fill-rate/độ phân giải ở màn lớn.** Từ 7 ms/khung (1280×664) lên 19–27 ms p50 và p99 53–91 ms ở 3840×2048, trong khi draw call và tam giác gần như không đổi (~64 / ~30k). Hình học nhẹ; GPU bị nghẽn ở pixel (antialias MSAA + DPR 2 + shader/texture 8k + toneMapping). `ShowcaseScene.tsx:474` `dpr={[1, 2]}`, `:476` `antialias: true`. Ở 4K ISS còn 32 FPS, p99 91 ms (giật rõ).
2. **Bộ nhớ texture 502 MB, nạp cùng lúc ở mọi cảnh.** Vào ISS vẫn nạp đủ texture Sun 8k + Earth 8k (mỗi 8192×4096 RGBA ≈ 128 MB, ~170 MB cùng mip). `<Preload all />` (`ShowcaseScene.tsx:~503`) và `TextureLoader` JPEG (`ShowcaseDiffuseGlobe.tsx:34`) → JPEG giải nén đầy đủ trong VRAM. Máy 6 GB còn ổn, máy tích hợp/di động thì dễ vỡ bộ nhớ. Đã có KTX2 loader nhưng chỉ cho GLB (`gltfAssetCache.ts`), texture hành tinh chưa dùng.
3. **CPU main thread: 330–610 ms script mỗi giây** (33–61% thời gian main thread) ở 130 FPS, tức ~2.5–4.7 ms JS/khung, chủ yếu `useFrame`. Có ≥ 8 `useFrame` trong `ShowcaseEntityLayer.tsx` (dòng 330, 519, 659, 770, 835), thêm `ShowcaseScene.tsx:221,241`, `ShowcaseCameraManager.tsx:146`, `ShowcaseDiffuseGlobe.tsx:161`. Mỗi nhãn tên có một `useFrame` riêng (`:659`). Máy yếu hơn sẽ chạm trần CPU trước GPU.
4. **Nhãn `<Html occlude>`** (`ShowcaseEntityLayer.tsx:709`): drei `occlude` raycast cảnh mỗi khung cho từng nhãn; cộng DOM transform mỗi khung (đã giới hạn `labelBudget: 24` trong `entityLod.ts`). Chưa đo tách riêng (cần profile Chrome); nghi ngờ, ưu tiên đo trước khi sửa.
5. **Vòng lặp luôn chạy**: không đặt `frameloop` (mặc định `always`), nên khi đứng yên vẫn render ~130 FPS, tốn pin/quạt trên laptop. Không đo điện năng; suy ra từ code.
6. **Draw call 60–74**: ở mức tốt, không phải nút thắt hiện tại. Quỹ đạo là `lineLoop` riêng từng cái (`:811`), vòng `ringGeometry`: có thể gộp nhưng lãi nhỏ.
7. **Tải/băng thông**: S3 trực tiếp, không CDN, không `Cache-Control` → mỗi lần mở lại phải xác thực lại 4.35 MB + 3.53 MB; ở xa Singapore sẽ chậm. Đo trong phiên: `8k_earth_daymap.jpg` mất 8.4 s, `8k_sun.jpg` 2.9–4.2 s tải về (lần đo nội bộ, mạng của máy này).
8. **Gói JS không liên quan 3D trên /explore**: `pixi.js` (~4 MB giải nén dev) + `pixi-live2d-display` (~2.5 MB) + 2 PNG live2d 2048 (5.5 s + 1 s) được kéo vào (`features/agent/ui/Live2DAvatar.tsx:134`). Đo trên bản dev; cần xác nhận lại bằng `next build`.

Ghi chú trung thực: FPS 127–140 ở 720p chỉ phản ánh trần màn hình 144 Hz, không phải trần của app. Đo trên bản `next dev`; bản production sẽ nhẹ hơn ở JS/hydration, nhưng không đổi nút thắt GPU/texture.

## 3. Nguồn đối chiếu (đã tra)
- NASA Eyes: [science.nasa.gov/eyes](https://science.nasa.gov/eyes/), [FAQ](https://science.nasa.gov/eyes/faq) (ứng dụng web chạy cả trên điện thoại), [release notes 2026-08](https://science.nasa.gov/blogs/eyes/2026/09/03/nasas-eyes-software-august-release-notes/) (địa hình Mars đầy đủ trên desktop). NASA không công bố kiến trúc render chi tiết ở các trang này; phần "cách NASA Eyes làm" dưới đây là **suy luận từ hành vi**, không phải tài liệu chính thức.
- BatchedMesh: [threejs.org/docs BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html), [SceneOptimizer](https://threejs.org/docs/pages/SceneOptimizer.html).
- WebGPU: [threejs.org manual WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer), [docs WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) (tự fallback WebGL 2), [R3F v10 migration](https://r3f.docs.pmnd.rs/next/migration/v10) (Canvas mặc định WebGPU, GLSL `ShaderMaterial`/`onBeforeCompile` phải dùng `@react-three/fiber/legacy`), [bài cảnh báo di chuyển không chỉ một dòng](https://www.codewithseb.com/blog/threejs-webgpu-renderer-migration-reality).
- Texture: [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html), [Khronos KTX Artist Guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/abb088ef6f2a015f830bfd942bd42930a543c6ca/KTXArtistGuide.md) (PNG/JPEG giải nén đầy đủ trong GPU, KTX giữ nén), [threejsresources textures guide](https://threejsresources.com/guides/textures), [Khronos KTX 2.0 + glTF](https://www.khronos.org/news/press/khronos-ktx-2-0-textures-enable-compact-visually-rich-gltf-3d-assets).
- Mesh: [meshoptimizer/gltfpack](https://github.com/zeux/meshoptimizer/blob/master/gltf/README.md).
- On-demand / scaling: [R3F scaling performance](https://r3f.docs.pmnd.rs/next/advanced/scaling-performance), [R3F pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls), [drei PerformanceMonitor](https://drei.docs.pmnd.rs/performances/performance-monitor).
- Worker render: [pmndrs/react-three-offscreen](https://github.com/pmndrs/react-three-offscreen) (thử nghiệm; dành cho app tự chứa).
- Quy mô vũ trụ: [true-scale flight three.js (logarithmicDepthBuffer + floating origin)](https://dev.to/kmkjsky/i-built-a-true-scale-space-flight-in-threejs-from-earth-to-andromeda-28l8), [thread discourse cùng dự án](https://discourse.threejs.org/t/discover-how-small-we-are-a-true-scale-flight-from-earth-to-andromeda-in-three-js/97067), [camera và floating origin](https://discourse.threejs.org/t/camera-and-floating-point-origin/51486), [lỗi precision khi dùng tỷ lệ thật](https://discourse.threejs.org/t/linematerial-wobbles-shakes-when-zooming-in-on-small-object/49650).
- Tổng hợp: [100 Three.js perf tips](https://www.utsubo.com/blog/threejs-best-practices-100-tips), [WebGPU migration checklist](https://www.utsubo.com/blog/webgpu-threejs-migration-guide).

## 4. Kỹ thuật xếp hạng (tăng FPS / công sức / rủi ro)

Thang: FPS ↑ = hiệu quả dự kiến ở máy mục tiêu (nhất là màn lớn/máy yếu). Các mức là **ước lượng**, chưa thử.

| # | Kỹ thuật | FPS ↑ | Công sức | Rủi ro | File cần sửa |
|---|---|---|---|---|---|
| 1 | **Độ phân giải động**: `PerformanceMonitor` + `dpr` thích ứng (giảm khi kéo/ bay camera, hạ khi p95 > 20 ms), cap DPR 1.5 mặc định | Cao ở 4K (nút thắt #1) | Thấp | Thấp (mờ tạm thời) | `ShowcaseScene.tsx` (Canvas `dpr`, thêm monitor) |
| 2 | **Tắt MSAA ở DPR ≥ 1.5**, thay SMAA/FXAA nếu cần | Cao ở 4K | Thấp | Thấp (răng cưa) | `ShowcaseScene.tsx:476` |
| 3 | **KTX2/Basis cho texture hành tinh** (8k → ktx2 UASTC/ETC1S, có mip sẵn), dùng `KTX2Loader` đã có | Giảm VRAM ~4–8× (502 MB → khoảng 60–125 MB) và tải nhanh hơn | Trung bình (pipeline `toktx`/gltf-transform + upload S3) | Trung bình (màu/banding, cần test từng map) | `ShowcaseDiffuseGlobe.tsx` (loader), `features/content3d/showcase/lib/showcaseMediaUrl.ts`, `gltfAssetCache.ts` (dùng chung `initKtx2Support`), `planetTextureQuality.ts` |
| 4 | **Bỏ `<Preload all />`; nạp texture theo khoảng cách**: texture 2k khi xa, 8k chỉ khi gần (streaming theo mip/đối tượng), giải phóng khi rời | Giảm VRAM + thời gian tải đầu | Trung bình | Trung bình (nháy khi đổi cấp) | `ShowcaseScene.tsx` (`Preload`), `ShowcaseDiffuseGlobe.tsx`, `ShowcaseEntityLayer.tsx` |
| 5 | **CDN + `Cache-Control: immutable`** (CloudFront trước S3, tên file có hash) | Tải lại lần 2 ~0 ms | Thấp (hạ tầng) | Thấp | hạ tầng; `docs/MEDIA_CLOUD.md`, biến `NEXT_PUBLIC_MEDIA_CDN` |
| 6 | **Giảm chi phí `useFrame`**: gộp các `useFrame` nhãn thành 1 vòng; cập nhật nhãn 20–30 Hz; bỏ tính khi vật ngoài frustum | CPU −30–50% (ước lượng) | Trung bình | Thấp–TB | `ShowcaseEntityLayer.tsx` (330, 519, 659, 770, 835) |
| 7 | **Nhãn không dùng `occlude` của drei**; dùng kiểm tra cầu có sẵn (`isOccludedBySphere`) hoặc nhãn sprite/canvas | CPU giảm (cần đo) | Thấp | Thấp | `ShowcaseEntityLayer.tsx:709` |
| 8 | **`frameloop="demand"` khi đứng yên** + `invalidate()` khi camera/quỹ đạo thay đổi (hoặc hạ trần 30 FPS khi idle) | Tiết kiệm pin/quạt, không đổi FPS lúc tương tác | Thấp–TB (quỹ đạo luôn chạy nên cần cờ "tạm dừng thời gian") | TB (quên invalidate → hình đứng) | `ShowcaseScene.tsx` (Canvas), mọi `useFrame` đổi trạng thái |
| 9 | **Tách chunk Live2D/Pixi** ra khỏi /explore (`dynamic` chỉ khi mở agent) | Tải đầu −~6.5 MB dev (cần đo bản build) | Thấp | Thấp | `features/agent/ui/Live2DAvatar.tsx:134` và nơi import nó |
| 10 | **BatchedMesh/InstancedMesh** cho tàu cùng loại, vòng, quỹ đạo | Thấp lúc này (60–74 draw call) | Trung bình | Trung bình | `ShowcaseEntityLayer.tsx`, `ShowcaseEntityMesh.tsx`. Đáng làm khi số thực thể >> 100 |
| 11 | **Meshopt/Draco + simplify LOD cho GLB** (đã có Draco; thêm LOD mesh theo `entityLod`) | Thấp–TB | Trung bình | Thấp | `gltfAssetCache.ts`, pipeline `gltfpack` |
| 12 | **Tính quỹ đạo trong Web Worker/WASM** (Kepler/SPICE) | Chỉ khi CPU là nút thắt (hiện 0.3–0.6 s/s script, chưa tách riêng phần quỹ đạo) | Cao | Trung bình | module quỹ đạo (tìm trong `lib/solarSystemData.ts` và `useFrame` ở `ShowcaseEntityLayer.tsx`); **đo trước** bằng Chrome Performance |
| 13 | **Floating origin + logarithmic depth** cho khoảng cách thiên hà/sao | Không tăng FPS; sửa z-fighting/rung ở tỷ lệ lớn | TB–Cao | Cao (ảnh hưởng mọi shader, log depth làm chậm fragment) | `ShowcaseScene.tsx:261-262` (near 0.1 / far ≥ 1500), `ShowcaseCameraManager.tsx` |
| 14 | **WebGPURenderer + TSL** | Chưa chắc; lợi thế ở nhiều draw call/compute | Cao | **Cao**: R3F v10 + `ShaderMaterial`/`onBeforeCompile`/postprocessing phải viết lại hoặc dùng `/legacy` | `package.json` (R3F 8 → 10, three), toàn bộ shader trong `components/3d/sky/*` |
| 15 | **OffscreenCanvas + worker** (`react-three-offscreen`) | Giải phóng main thread | Cao | Cao (thử nghiệm; `Html` nhãn, sự kiện, Zustand không chạy trong worker) | toàn bộ `ShowcaseScene` |

Khuyến nghị bỏ qua lúc này: 12–15 (công sức/rủi ro lớn, số đo hiện chưa chứng minh cần).

## 5. Kế hoạch theo đợt

**Đợt 0 – đo chuẩn (0.5 ngày).** Thêm `?perf=1` hiển thị `renderer.info` + p95 khung; chạy `next build && next start`, lặp lại bảng §1 trên bản production; Chrome Performance trace để tách chi phí `useFrame`/nhãn/quỹ đạo. Đo thêm máy yếu (Intel UHD, dùng cờ chọn GPU) vì số hiện chỉ từ RTX 3050.

**Đợt 1 – thắng nhanh, rủi ro thấp (1–2 ngày): #1, #2, #5, #7, #9.** Mục tiêu: 4K ISS từ 32 FPS lên ≥ 60, p99 < 25 ms; lần tải lại < 1 s cho texture.

**Đợt 2 – bộ nhớ và tải (3–5 ngày): #3, #4.** Mục tiêu: texture VRAM < 150 MB, không còn `Preload all` cho texture 8k; giữ chất lượng khi zoom sát (kiểm tay từng hành tinh).

**Đợt 3 – CPU (2–4 ngày): #6, #8.** Mục tiêu: script < 150 ms/s; idle < 5% GPU.

**Đợt 4 – chỉ khi số liệu đòi hỏi: #10–#13.** Quyết định lại sau đợt 3 bằng số đo mới.

**Đợt 5 – nghiên cứu riêng (spike 2–3 ngày, không merge): #14, #15** trên nhánh thử.

Sau mỗi đợt: chạy lại `D:\tmp\pwcheck\perf.js`, thêm bảng "sau" vào cuối file này.

## 6. Chưa kiểm
- `renderer.info.memory` thật (geometries/textures/programs); số tam giác chỉ mode TRIANGLES.
- Bản production, máy yếu/di động, mạng chậm, các cảnh còn lại (Saturn, Eros, nhiều tàu đồng loạt khi zoom xa).
- Chi phí nhãn `occlude` và quỹ đạo tách riêng; các con số "FPS ↑" ở §4 là ước lượng, chưa thử nghiệm.
