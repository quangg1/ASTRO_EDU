# Lộ trình nâng cấp Cosmo Learn (từ 12/2026)

Hướng sản phẩm: **một hệ thống thiên văn học bằng tiếng Việt, học qua khám phá** — Lộ trình học là xương sống,
Khám phá 3D + Bách khoa + Địa danh là nơi kiến thức "sống", mọi thứ nối bằng đồ thị tri thức và được ghi
nhớ/ôn tập theo người học. Khóa học (catalog bán khóa) **tạm tắt** (`NEXT_PUBLIC_FEATURE_COURSES`) cho tới khi
lõi trên đủ tốt.

## Đã xong (nhánh `feat/solar-encyclopedia`, PR #9)

| Hạng mục | Kết quả |
|---|---|
| P0–P2 Explore | Hệ Mặt Trời theo ephemeris thật, ~113k tiểu hành tinh/sao chổi, LOD kiểu NASA Eyes |
| P3 Đồ thị tri thức | URN chung, 660 node / 1.798 cạnh, rail "Liên quan" ở mọi màn, backfill DB |
| P4 Bách khoa (dữ liệu) | 9 bài (Mặt Trời + 8 hành tinh) × 3 độ sâu, trong Mongo, API + mastery `enc:` |
| Điểm neo bề mặt | 24 địa danh / 5 thiên thể, ảnh NASA, marker 3D + bay camera + cửa sổ quan sát, mastery `anc:` |
| UI/UX | Hệ thiết kế Deep Space; panel Explore, Lịch sử sâu làm lại theo kiểu mở dần |
| Hiệu năng | Hết khựng khi đổi thiên thể (long task 625 ms → 0): giải mã texture trong worker, ≤ 4096 px |
| Đang chạy | Session Sonnet `lp-content` viết lại 181 bài Lộ trình (nội dung hiện là placeholder) |

## Thứ tự tiếp theo

Mỗi giai đoạn có **tiêu chí xong** đo được; làm theo thứ tự, trừ khi ghi "song song".

### N1 — Nội dung Lộ trình thật (đang chạy, song song)
- 181 bài viết lại (nguồn, ảnh NASA đã xác minh, biểu đồ số liệu thật, công thức ở mức Nghiên cứu).
- Áp vào DB bằng `npm run lp:content -- --apply-db --yes` (chỉ thay bài còn placeholder, sao lưu trước).
- **Xong khi**: 181/181 qua `--check`; review ngẫu nhiên 10 bài/module; recall quiz sinh lại từ nội dung mới (N4).

### N2 — Trang Bách khoa (giao diện còn thiếu của P4)
- `/encyclopedia` (mục lục 9 thiên thể), `/encyclopedia/[id]` (quả cầu nhỏ, infobox tự sinh, tab 3 độ sâu,
  dòng thời gian, kiểm tra nhanh → mastery `enc:`, rail liên quan, danh sách địa danh), `/encyclopedia/compare`.
- Link hai chiều: panel Explore "Đọc bách khoa", cửa sổ địa danh → mục bách khoa, bài Lộ trình → bài bách khoa.
- **Xong khi**: 9 trang đọc tốt ở 1890×856 và 375×812; link `enc:` trong lịch ôn mở đúng trang.

### N3 — Mở rộng thế giới khám phá (song song với N2)
- Bách khoa cho mặt trăng lớn & hành tinh lùn: Mặt Trăng, Io, Europa, Ganymede, Titan, Enceladus, Triton, Pluto, Ceres.
- Địa danh: Sao Kim (radar Magellan), Sao Thủy (MESSENGER), Io, Enceladus, Pluto (Sputnik Planitia), Ganymede, thêm
  Trái Đất (đài quan sát Việt Nam: Đài thiên văn Nha Trang / Hòa Lạc).
- Studio: màn sửa bài bách khoa + địa danh (API `PUT` đã có) — giáo viên tự thêm, có xem trước.
- **Xong khi**: ≥ 20 bài bách khoa, ≥ 60 địa danh; Studio tạo được địa danh mới không cần dev.

### N4 — Vòng học tập khép kín
- Recall quiz của Lộ trình sinh lại từ nội dung mới (AI gợi ý → người duyệt), gắn concept.
- Trang "Ôn tập hôm nay": gom bài LP + `enc:` + `anc:` đến hạn, một luồng làm liên tục.
- Bản đồ tri thức hiện độ thuộc theo concept (mastery đã có ở API).
- **Xong khi**: người học có tài khoản thấy danh sách ôn tập mỗi ngày; tỉ lệ quay lại 7 ngày đo được.

### N5 — Hành trình (Voyage) — tính năng nổi bật tiếp theo
- Tuyến theo sứ mệnh thật: Apollo 11, Perseverance (Hohmann), Voyager 2 (Grand Tour), Cassini (VVEJGA),
  MESSENGER, Parker. Mỗi chặng = một đơn vị học (`voy:`), HUD số liệu thật (khoảng cách, độ trễ ánh sáng, vận tốc).
- Xây trên "stories" + quỹ đạo JPL Horizons đã có. Không làm cockpit; HUD tối giản (đã chốt).
- **Xong khi**: 3 tuyến đầu chạy trọn, có kiểm tra cuối tuyến và tem hộ chiếu.

### N6 — Hạ tầng & hiệu năng (song song, nên làm sớm)
- CDN CloudFront trước bucket media — **hướng dẫn: `docs/ops/cdn-cloudfront.md`** (bạn thao tác AWS).
- Chuyển ảnh CMS `showcase-entities/` sang KTX2 (`.lo` + đầy đủ) → ít VRAM, không giải mã JPG.
- Đo bằng bản production: Lighthouse, Web Vitals (LCP/INP), ngân sách JS cho `/explore`.
- Giám sát lỗi (Sentry hoặc tương đương) cho client + API; sửa lỗi có sẵn: overlay "2 errors" khi API tắt,
  `LessonRelatedQuestions` fetch không bắt lỗi, Live2D bị CSP chặn.
- Sao lưu Mongo định kỳ (Atlas backup) trước khi chạy các script `--apply-db`.
- **Xong khi**: cache hit CDN ≥ 90%; LCP trang chủ < 2,5 s (4G); 0 lỗi console ở luồng chính.

### N7 — Chất lượng & kiểm thử
- E2E (Playwright) cho 6 luồng: trang chủ → Explore → chọn thiên thể → địa danh → kiểm tra; Lịch sử sâu;
  Lộ trình → bài → quiz; Bách khoa; đăng nhập; ôn tập.
- Chạy `check:guards`, `tsc`, test API trong CI cho mọi PR.

### Để sau (chưa làm)
- **Khóa học**: bật lại khi N1–N4 xong; khi đó Khóa học = gói chọn lọc từ Lộ trình + bài tập/lớp, không phải hệ nội dung riêng.
- Gem shop, cockpit, đa ngôn ngữ (i18n tiếng Anh).

## Phân công gợi ý

| Việc | Ai/mô hình | Lý do |
|---|---|---|
| Viết nội dung (N1, bài bách khoa N3) | Sonnet (session riêng) | dài, tốn thời gian, cần nghiên cứu nhưng không nặng kiến trúc |
| Giao diện + kiến trúc (N2, N4, N5) | Opus (session chính) | nhiều ràng buộc, đụng 3D và nhiều module |
| AWS / CDN (N6) | Bạn | cần quyền tài khoản AWS |
| Duyệt nội dung | Bạn / giáo viên | kiểm tra ngẫu nhiên trước khi `--apply-db` |
