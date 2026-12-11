# Manifest texture v2: bậc kích thước + bản đồ mới (2026-12-11)

**Trạng thái: chưa lên S3.** File đã chuẩn bị bằng `client/scripts/build-texture-tiers.mjs` từ ảnh gốc public domain; người có quyền AWS chạy lệnh upload ở cuối.

> Kiểm bằng HEAD ngày 2026-12-11: các file trong `manifest-textures.md`, `manifest-small-bodies.md`, `manifest-spacecraft.md` **đã có trên bucket** (manifest cũ ghi "chưa lên" là lỗi thời). Bucket hiện có 23 texture + 34 model được code tham chiếu.

## Vì sao có bậc

Mỗi bản đồ có `<tên>_{256,1024,2048,4096,8192}.jpg` (không phóng to quá ảnh gốc; ảnh không chạm mốc có thêm `_full`). Client tải bậc nhỏ trước, bậc lớn chỉ khi thiên thể chiếm nhiều pixel trên màn hình (xem `docs/plans/solar-encyclopedia-and-knowledge-graph.md` §C.3). Key `<tên>_nasa.jpg` = bậc 2048, thay trực tiếp key đang dùng.

## Bản đồ

| Tên | File xuất | Ảnh gốc | Giấy phép | Ghi công |
|---|---|---|---|---|
| titan | titan_256/1024/2048/4096.jpg (6/57/172/432 KB), **titan_nasa.jpg thay bản cũ 48 KB** | 5760×2880 | Public domain | NASA/JPL-Caltech/University of Arizona (Cassini ISS, PIA22770) |
| umbriel | umbriel_256/1024/full.jpg (3/21/34 KB) | 1440×720 | Public domain | NASA/JPL-Caltech, USGS (Voyager 2; phủ một phần) |
| phoebe *(mới)* | phoebe_256/1024/2048/full.jpg (7/57/153/255 KB), phoebe_nasa.jpg | 3228×1900 → cắt khung 2920×1480 | Public domain | NASA/JPL/Space Science Institute (Cassini, PIA07775) |
| jupiter | jupiter_256/1024/2048/full.jpg (6/68/209/453 KB) | 3601×1801 | Public domain | NASA/JPL/Space Science Institute (Cassini, PIA07782) |
| moon | moon_256/1024/2048/4096/8192.jpg (6/75/289/913/3440 KB), **moon_nasa.jpg thay bản cũ** | 8192×4096 | Public domain | NASA's Scientific Visualization Studio (CGI Moon Kit, LRO LROC) |
| earth_night | earth_night_256…8192.jpg (3/31/103/301/1083 KB), **earth_night_nasa.jpg thay bản cũ** | 13500×6750 | Public domain | NASA Earth Observatory (Black Marble 2016, Suomi NPP VIIRS) |
| earth_clouds | earth_clouds_256/1024/2048.jpg (11/134/473 KB) | 2048×1024 | Public domain | NASA Earth Observatory (Blue Marble, R. Stöckli) |
| earth_specular *(mới)* | earth_specular_1024/2048.jpg (49/135 KB) — nước trắng, đất đen | GEBCO 5400×2700 | Public domain (ghi GEBCO) | NASA Earth Observatory / GEBCO |
| earth_normal *(mới)* | earth_normal_1024/2048.png (402/1393 KB) — Sobel từ địa hình | GEBCO 5400×2700 | Public domain (ghi GEBCO) | NASA Earth Observatory / GEBCO |

**Sửa lỗi:** `textures/nasa/moon_nasa.jpg` trên bucket hiện là **1913×1911 (vuông)**, không phải bản đồ 2:1 → Mặt Trăng đang bị kéo méo. Bản mới 2048×1024 sửa lỗi này.

**Không ghi đè (bản trên S3 tương đương):** `umbriel_nasa.jpg`, `jupiter_nasa.jpg`, `earth_clouds_nasa.jpg` — chỉ upload các bậc.

## Model 3D mới

| Tên | Key | Kích thước | Giấy phép | Nguồn |
|---|---|---|---|---|
| Arrokoth | models/small-bodies/arrokoth.glb | 295 KB | NASA, sử dụng tự do | https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/a/Arrokoth.glb |
| Hyperion | models/small-bodies/hyperion.glb | 1259 KB | NASA, sử dụng tự do | https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/h/Hyperion_1_1000.glb |

## Còn thiếu (chưa có bản đồ thật public domain)

Hyperion, Amalthea, Proteus, Nereid (chỉ có bản đồ Stooke trên PDS — máy chủ chặn tải tự động), Arrokoth (chỉ ~1/3 bề mặt được chụp → dùng model), Eris/Haumea/Makemake (chưa từng được chụp) → các vật này dùng **thiên thể sinh bằng thuật toán** (`proceduralBody.ts`).

Đợt 2 đã xác minh nguồn nhưng chưa tải (~1,9 GB): Sao Kim Magellan màu 8k, Vesta Dawn, Pluto/Charon New Horizons 300 m, Sao Hoả Viking màu, Sao Thổ Cassini (FITS).

## Lệnh upload (PowerShell, người có quyền AWS chạy)

`Cache-Control` dài hạn vì tên file cố định theo nội dung bậc; khi cập nhật ảnh, đổi tên (vd. `_v2`) thay vì ghi đè.

```powershell
$d = "<thư mục _downloads\out>"
aws s3 cp "$d\textures\nasa" "s3://astro-edu-media/textures/nasa/" --recursive --region ap-southeast-1 --exclude "*" --include "*.jpg" --content-type image/jpeg --cache-control "public, max-age=31536000, immutable"
aws s3 cp "$d\textures\nasa" "s3://astro-edu-media/textures/nasa/" --recursive --region ap-southeast-1 --exclude "*" --include "*.png" --content-type image/png --cache-control "public, max-age=31536000, immutable"
aws s3 cp "$d\models\small-bodies" "s3://astro-edu-media/models/small-bodies/" --recursive --region ap-southeast-1 --content-type model/gltf-binary --cache-control "public, max-age=31536000, immutable"
aws s3 ls s3://astro-edu-media/textures/nasa/ --region ap-southeast-1
```

## Hình dạng thật tiểu hành tinh (DAMIT)

- Nguồn: DAMIT bản xuất `damit-20261211T010302Z` (3,83 GB, chứa 22.777 mô hình của 14.469 tiểu hành tinh; Ceres/Vesta/Eros… không có trong bản xuất — đã có model NASA) + bảng `exports/table/{asteroids,references,asteroid_models_references}`.
- Giấy phép **CC BY 4.0**, bắt buộc ghi: bài báo gốc của mô hình (hoặc link trang mô hình), *Ďurech, Sidorin & Kaasalainen (2010), A&A 513, A46*, và link DAMIT. App hiện dòng này dưới khung "Hình dạng thật" (`damitCredit()`).
- Xuất bằng `client/scripts/build-damit-models.mjs`: **11.962 vật** trùng với tập 113k vật thể nhỏ đang hiển thị, mỗi vật một file `models/damit/v1/<số hiệu>.bin` (TB 10 KB, tổng 117 MB) + `index.json` (622 KB: trục quay λ/β, chu kỳ, JD0/φ0, tài liệu).
- Tải theo nhu cầu: chỉ khi người dùng chọn vật đó (`?sb=<số hiệu>` cũng mở thẳng). Khi chưa upload, client thử `/models/damit/v1/` trên chính app (dev).

```powershell
aws s3 cp "$d\models\damit\v1" "s3://astro-edu-media/models/damit/v1/" --recursive --region ap-southeast-1 --exclude "*" --include "*.bin" --content-type application/octet-stream --cache-control "public, max-age=31536000, immutable"
aws s3 cp "$d\models\damit\v1\index.json" "s3://astro-edu-media/models/damit/v1/index.json" --region ap-southeast-1 --content-type application/json --cache-control "public, max-age=86400"
```

Ba key sẽ bị **ghi đè có chủ đích**: `titan_nasa.jpg`, `moon_nasa.jpg`, `earth_night_nasa.jpg` (xem lý do ở bảng trên).
