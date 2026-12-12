# Ảnh trang chủ (`/landing/*.webp`)

Tất cả là ảnh chụp **từ chính app** (canvas WebGL), không dùng ảnh ngoài:

| File | Chụp ở |
|---|---|
| `feature-solar.webp` | Khám phá 3D — Trái Đất (`/explore?view=solar&entity=planet-earth`) |
| `feature-sky.webp` | La bàn chòm sao — Lạp Hộ + Ngân Hà, Atacama |
| `feature-path.webp` | Lịch sử sâu — kỷ Jura |
| `feature-ai.webp` | Lịch sử sâu — va chạm Theia, 4,5 Ga |
| `feature-calendar.webp` | La bàn chòm sao — chạng vạng Đà Lạt, trăng lưỡi liềm |
| `feature-community.webp`, `site-*.webp` | La bàn chòm sao — buổi tối ở từng điểm ngắm sao |

Phong cảnh dưới đường chân trời là ảnh Poly Haven (CC0), Dải Ngân Hà là NASA SVS Deep Star Maps 2020
(phạm vi công cộng) — xem `public/sky/README.md`.

Chụp lại: mở trang ở viewport 1440×900, lấy `canvas.toDataURL()` của canvas WebGL lớn nhất ngay trong
khung hình vừa vẽ (khung Khám phá chỉ vẽ khi có thay đổi), cắt + nén WebP (q78) bằng sharp.
