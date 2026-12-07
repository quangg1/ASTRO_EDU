# Báo cáo kiểm UI tàu / tiểu hành tinh mới

Ngày: 2026-11-25. Trang: `/explore?view=solar&entity=<id>` trên `next dev` tại 127.0.0.1:3190.
Trình duyệt: Chromium headless với GPU thật (ANGLE d3d11, NVIDIA RTX 3050), 1280x720. Ảnh trong `ui-shots/` là ảnh sau khi sửa.

## Nguyên nhân gốc và cách sửa
Mọi model Draco (hầu hết file mới, cả `iss_nasa.glb` cũ) không giải mã được. Trình duyệt chặn Web Worker của bộ giải mã Draco: CSP trong `client/next.config.js` không có `worker-src`, nên rơi về `script-src` mà `script-src` không có `blob:`. Triệu chứng trước khi sửa: tiểu hành tinh chỉ hiện đĩa tròn nâu (quả cầu thay thế), tàu bị màn trắng xám.

Đã sửa 1 dòng trong `client/next.config.js`: thêm `"worker-src 'self' blob:"` vào mảng `csp`. Sau sửa, không còn lỗi CSP về worker và model hiện ra.

## Kết quả sau khi sửa
- 22/22 file tải HTTP 200. FPS 38 đến 143 (GPU thật). Không có lỗi model trong console (chỉ lỗi sẵn có: Google Tag Manager bị CSP chặn, API :5000 không chạy, cảnh báo hydration).
- Tiểu hành tinh: Eros, Itokawa, Vesta, Toutatis, Kleopatra hiện đúng hình đá/củ lạc. Bennu hiện cầu sáng một phía. Ceres hiện cầu có texture.
- Tàu: thấy model rõ ở dscovr, hubble, iss, mro, magellan, messenger, parker, stardust, dawn, deep_space_1, ladee. Ảnh sc-mars_odyssey và sc-osiris_rex ở lần chụp 14 giây còn trắng xám (camera đang bay); chụp lại sau 30 giây thì hiện bình thường.
- sc-lro: camera đứng ở Trái Đất, thấy vòng đánh dấu trên quỹ đạo, chưa thấy rõ tàu (LRO quay quanh Mặt Trăng, rất nhỏ). Chưa kiểm sát.
- Không sửa `modelScale`/`modelRotationDeg`: các model hiện kích thước/hướng chấp nhận được trong ảnh. Chưa chạy `tsc` (không đổi TypeScript).

## Bảng
| Thực thể | File tải | FPS | Lỗi console | Ảnh |
|---|---|---|---|---|
| sc-hubble | 200 nasa/hubble_nasa.glb | 71 | không | `ui-shots/sc-hubble.png` |
| sc-dscovr | 200 nasa/dscovr_nasa.glb | 135 | không | `ui-shots/sc-dscovr.png` |
| sc-mro | 200 nasa/mro_nasa.glb | 104 | không | `ui-shots/sc-mro.png` |
| sc-mars_odyssey | 200 nasa/mars_odyssey_nasa.glb | 139.5 | không | `ui-shots/sc-mars_odyssey.png` |
| sc-mars_global_surveyor | 200 nasa/mars_global_surveyor_nasa.glb | 95 | không | `ui-shots/sc-mars_global_surveyor.png` |
| sc-magellan | 200 nasa/magellan_nasa.glb | 125.5 | không | `ui-shots/sc-magellan.png` |
| sc-messenger | 200 nasa/messenger_nasa.glb | 96.5 | không | `ui-shots/sc-messenger.png` |
| sc-lro | 200 nasa/lro_nasa.glb | 54.5 | không | `ui-shots/sc-lro.png` |
| sc-ladee | 200 nasa/ladee_nasa.glb | 38.5 | không | `ui-shots/sc-ladee.png` |
| sc-parker_solar_probe | 200 nasa/parker_solar_probe_nasa.glb | 109 | không | `ui-shots/sc-parker_solar_probe.png` |
| sc-osiris_rex | 200 nasa/osiris_rex_nasa.glb | 140.5 | không | `ui-shots/sc-osiris_rex.png` |
| sc-dawn | 200 nasa/dawn_nasa.glb | 107 | không | `ui-shots/sc-dawn.png` |
| sc-deep_space_1 | 200 nasa/deep_space_1_nasa.glb | 141.5 | không | `ui-shots/sc-deep_space_1.png` |
| sc-stardust | 200 nasa/stardust_nasa.glb | 139 | không | `ui-shots/sc-stardust.png` |
| asteroid-bennu | 200 small-bodies/bennu.glb | 139.5 | không | `ui-shots/asteroid-bennu.png` |
| asteroid-eros | 200 small-bodies/eros.glb | 142 | không | `ui-shots/asteroid-eros.png` |
| asteroid-itokawa | 200 small-bodies/itokawa.glb | 142.5 | không | `ui-shots/asteroid-itokawa.png` |
| asteroid-vesta | 200 small-bodies/vesta.glb | 139.5 | không | `ui-shots/asteroid-vesta.png` |
| asteroid-toutatis | 200 small-bodies/toutatis.glb | 143 | không | `ui-shots/asteroid-toutatis.png` |
| asteroid-kleopatra | 200 small-bodies/kleopatra.glb | 142 | không | `ui-shots/asteroid-kleopatra.png` |
| dwarf-ceres | 200 nasa/ceres_nasa.jpg | 137.5 | không | `ui-shots/dwarf-ceres.png` |
| sc-iss | 200 nasa/iss_nasa.glb | 99 | không | `ui-shots/sc-iss.png` |

Không commit, không push, không upload S3. Dev server đã tắt.
Lưu ý: sửa CSP chạm file cấu hình ngoài phạm vi ban đầu; chưa chạy test client.
