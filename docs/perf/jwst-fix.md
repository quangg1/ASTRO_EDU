# Sửa lỗi: bấm JWST chỉ thấy sao

## Nguyên nhân
Tàu có tải và có hiện, nhưng camera dừng quá xa (~10 lần).
`resolveShowcaseEntityCloseupDistance` (showcaseCameraFraming.ts) tính cỡ tàu bằng
`resolveCraftModelBodySceneSize`, có sàn 0.16 và bỏ qua `modelScale` nhỏ (0.1).
Cỡ thật của GLB (ShowcaseModelEntityMesh) là `max(size*2.4, 0.42) * modelScale * 1.35` ≈ 0.057.
Camera ở 0.55 nên tàu chỉ ~40 px, nhìn như chỉ có sao. Lỗi chung cho mọi tàu có `modelScale` < 1
(cả 14 tàu mới có 0.1), không riêng JWST. Không phải do quỹ đạo L2, glb tải lỗi hay LOD
(glb trả 200, tàu có render). Bản cũ cũng lỗi vì công thức này có từ trước.

## Cách sửa
Khoảng cách camera tính từ cỡ thật của mesh: `clamp(meshDiameter * 3.5, 0.2, 0.55)`.
Sàn 0.2 = `minDistance` của OrbitControls (ShowcaseScene.tsx, không đổi).
Tàu có modelScale 1 vẫn ở 0.55 như cũ.

## File đổi
- `client/src/features/content3d/showcase/lib/showcaseCameraFraming.ts` (một khối trong hàm closeup distance)
- Không đổi showcaseCatalogBundle.json, ShowcaseEntityMesh*.tsx, ShowcaseScene.tsx.

## Ảnh trước/sau (Playwright, RTX 3050 qua d3d11, next dev 3190, chờ 30 s)
- JWST: `D:\galaxies\docs\perf\jwst-shots\before-sc-jwst.png` (tàu ~40 px) -> `after-sc-jwst.png` (tàu rõ, ~200 px)
- Hubble: `after-sc-hubble.png`, Juno: `after-sc-juno.png`, ISS: `after-sc-iss.png` đều thấy tàu, FPS 113-145.
- Ảnh "before" của Hubble/Juno hỏng do dev server biên dịch lần đầu (CSS 404), không dùng.

## Kiểm
`npx tsc --noEmit` sạch. Không commit, không upload S3.
Chưa kiểm: tàu cần gần hơn 0.2 (cần hạ minDistance), 14 tàu còn lại ngoài 4 tàu trên.
