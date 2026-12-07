# Perf sau Đợt 0 + Đợt 1 (2026-11-26)

Môi trường: bản **production** (`next build` + `next start`, 127.0.0.1:3191), RTX 3050, Chromium d3d11, màn ~144 Hz. Script `D:\tmp\pwcheck\perf2.js` (bản sao của `perf.js`, thêm `?perf=1`, đọc HUD). Cùng cảnh, 25 s chờ, đo 6 s. Số thô: `docs/perf/wave1/raw-before.json`, `raw-after.json`, `raw-afterjuno.json`. Ảnh: `docs/perf/wave1/shot-{before,after}-*.png`.
"Trước" = bản production chỉ có HUD (chưa sửa gì). Số trong audit cũ là bản dev, nên không so trực tiếp.

## Bảng trước / sau

| Cảnh | FPS trước → sau | p95 ms trước → sau | p99 ms trước → sau | Canvas trước → sau |
|---|---|---|---|---|
| Hệ mặt trời 720p DPR1 | 144 → 133 | 8.3 → 11.7 | 10.5 → 15.7 | 1280x664 (như nhau) |
| ISS 720p DPR1 | 121 → 137 | 13.4 → 10.2 | 16.4 → 12.4 | như nhau |
| Juno 720p DPR1 | 138 → 140 | 10.2 → 9.2 | 13.1 → 13.6 | như nhau |
| Sao Mộc 720p DPR1 | 128 → 132 | 12.1 → 12.0 | 16.4 → 15.2 | như nhau |
| **Hệ mặt trời 1080p DPR2** | **48 → 115** | **43.1 → 12.8** | **49.0 → 15.8** | 3840x2048 → 2784x1484 (dpr 1.45) |
| **ISS 1080p DPR2** | **44 → 86** | **46.1 → 17.0** | **56.8 → 20.7** | 3840x2048 → 2496x1331 (dpr 1.3) |

720p DPR1: không đổi trong sai số đo (dpr cố định 1, MSAA vẫn bật). Dao động ±10% giữa các lần chạy là nhiễu.
Draw call/tam giác không đổi (~60-75 / 28-38k). JS script ms/giây ở 720p: trước 342-619, sau 333-341 (cũng giảm nhẹ, chưa rõ do nhãn hay nhiễu).
HUD `renderer.info` (khung cuối): geometries 49-74, textures 1-3, programs 19-21.

## Từng sửa

| # | Việc | Kết quả |
|---|---|---|
| Đợt 0 | `?perf=1`: HUD fps/p50/p95/p99 + calls/tris/geometries/textures/programs/dpr; xuất `window.__perf` | Làm. File mới `ShowcasePerfHud.tsx`. |
| 1 | DPR thích ứng: trần `min(devicePixelRatio, 1.5)`, `PerformanceMonitor` hạ về tối thiểu 1 khi chậm (chỉ bật khi trần > 1) | Làm. Hiệu quả chính: 4K ISS 44 → 86 FPS. Lần thử đầu cho sàn 0.75 làm DPR1 xuống 0.98 (mờ không cần thiết), đã sửa sàn = 1. |
| 2 | Tắt MSAA khi DPR máy >= 1.5 (quyết lúc tạo context) | Làm. Không dùng SMAA/FXAA (chưa có postprocessing trong dự án). Xem ảnh 4K: cạnh ISS vẫn sắc, không thấy răng cưa rõ; hai ảnh trước/sau ở thời điểm quỹ đạo khác nhau nên không so từng pixel. |
| 7 | Bỏ `occlude` của drei ở nhãn; giữ kiểm tra cầu `isOccludedBySphere` sẵn có | Làm. Rủi ro: nhãn sau thiên thể không có `occluderPosition` giờ không bị che. Chưa đo riêng đóng góp vào CPU. |
| 9 | Live2D/Pixi | **Làm một phần.** Code đã dùng `dynamic` + `import('pixi.js')` sẵn, nên không tách thêm được. Chỉ hoãn mount avatar 3 giây sau khi widget mount (`avatarIdle`). Vẫn tải trong cảnh /explore (11 request live2d/cubism sau ~15 s), chưa bỏ khỏi /explore. Muốn bỏ hẳn phải đổi UI (chỉ tải khi mở chat). Bundle /explore 944 kB trước và sau, không đổi. |

Không làm theo yêu cầu: #3, #4, #5, không chạy `aws s3 cp`, không đổi shader, không commit.

## Kiểm
- `tsc --noEmit`: sạch. `next build`: qua.
- /explore console: cùng tập lỗi trước và sau (ERR_CONNECTION_REFUSED tới API, CSP chặn gtag và Cubism CDN, Geolocation). Không lỗi mới.
- Một lần đo Juno bị crash do tải `8k_saturn_ring_alpha.png` từ S3 thất bại (lỗi mạng, error boundary hiện "Đã xảy ra lỗi giao diện"); chạy lại bình thường. Không liên quan thay đổi, nhưng là điểm yếu có sẵn: một texture lỗi làm sập cả trang.

## File đổi
- `client/src/components/3d/showcase/ShowcaseScene.tsx` (dpr, MSAA, PerformanceMonitor, HUD)
- `client/src/components/3d/showcase/ShowcasePerfHud.tsx` (mới)
- `client/src/components/3d/showcase/ShowcaseEntityLayer.tsx` (bỏ `occlude`)
- `client/src/features/agent/ui/CosmoAssistantWidget.tsx` (hoãn avatar 3 s)

Chưa kiểm: máy yếu/Intel UHD, màn DPR1 4K thật, đo CPU riêng của nhãn.
