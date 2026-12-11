# Đưa media lên CDN (CloudFront) — để CDN không phải điểm nghẽn

> Hiện trạng (12/2026): texture, model, ảnh Studio nằm ở bucket S3 `astro-edu-media` (ap-southeast-1) và
> trình duyệt tải **thẳng từ S3**. S3 không phải CDN: mỗi lượt tải đi về Singapore, không cache ở biên,
> không nén, không HTTP/3, và giới hạn request/giây theo prefix. CloudFront đặt trước bucket giải quyết cả ba.
>
> Mọi lệnh dưới đây **bạn tự chạy** (cần quyền AWS của bạn). Thay `<...>` bằng giá trị thật.

## 0. Mục tiêu đo được

| Chỉ số | Mục tiêu |
|---|---|
| Cache hit ratio (CloudFront → Monitoring) | ≥ 90% sau 1 ngày chạy thật |
| Thời gian tải texture 4k (lần 2 trở đi, VN) | < 150 ms (cache trình duyệt / biên) |
| Đổi thiên thể trong Explore | không có long task > 50 ms (đã đạt nhờ worker giải mã, commit `3e10196`) |
| Lỗi CORS / 403 trong console | 0 |

## 1. Chuẩn bị file trong bucket (làm trước khi bật CDN)

**Quy tắc vàng: không bao giờ ghi đè cùng một key.** Muốn đổi ảnh → tải lên tên mới (`8k_mars.v2.jpg`),
rồi đổi URL trong Studio. Nhờ vậy có thể cache 1 năm mà không cần invalidation.

Gắn `Cache-Control` + `Content-Type` đúng cho file đã có (chạy lại được, không đổi nội dung):

```bash
B=s3://astro-edu-media

# Texture / model / ảnh Studio: bất biến → cache 1 năm
aws s3 cp $B/textures/ $B/textures/ --recursive --metadata-directive REPLACE \
  --cache-control "public, max-age=31536000, immutable" --exclude "*.json"
aws s3 cp $B/showcase-entities/ $B/showcase-entities/ --recursive --metadata-directive REPLACE \
  --cache-control "public, max-age=31536000, immutable"
aws s3 cp $B/models/ $B/models/ --recursive --metadata-directive REPLACE \
  --cache-control "public, max-age=31536000, immutable" --content-type model/gltf-binary --exclude "*" --include "*.glb"

# KTX2 cần content-type riêng (S3 không tự nhận)
aws s3 cp $B/textures/ $B/textures/ --recursive --metadata-directive REPLACE --exclude "*" --include "*.ktx2" \
  --content-type image/ktx2 --cache-control "public, max-age=31536000, immutable"

# Manifest / JSON danh mục: thay đổi được → cache ngắn
aws s3 cp $B/textures/ktx2-manifest.json $B/textures/ktx2-manifest.json --metadata-directive REPLACE \
  --content-type application/json --cache-control "public, max-age=300, stale-while-revalidate=3600"
```

> Lưu ý `--metadata-directive REPLACE` với `--recursive` đặt **cùng một** content-type cho mọi file khớp
> filter — vì vậy mỗi lệnh lọc theo đuôi file. Kiểm tra lại bằng `aws s3api head-object --bucket astro-edu-media --key textures/8k_mars.jpg`.

Đồng thời sửa các file đang 404/403 (vd. `textures/nasa/uranus_nasa.jpg` trả 403 — file không tồn tại).

## 2. Tạo CloudFront distribution

Console → CloudFront → **Create distribution**:

1. **Origin domain**: chọn `astro-edu-media.s3.ap-southeast-1.amazonaws.com` (REST endpoint, *không* phải website endpoint).
2. **Origin access**: *Origin access control settings (recommended)* → Create control setting (Sign requests).
   Sau khi tạo, CloudFront hiện **bucket policy** — copy, dán vào S3 → Permissions → Bucket policy.
3. **Origin Shield**: *Yes*, region **Asia Pacific (Singapore)** — gom request từ mọi edge về một lớp cache
   trước S3 → S3 gần như chỉ phục vụ lần đầu của mỗi file.
4. **Viewer protocol**: Redirect HTTP to HTTPS. **HTTP versions**: HTTP/2 and HTTP/3.
5. **Cache policy**: `CachingOptimized` (tôn trọng `Cache-Control` của object; nén gzip + brotli bật sẵn).
6. **Origin request policy**: `CORS-S3Origin` (chuyển header `Origin` để S3 trả CORS đúng).
7. **Response headers policy**: tạo policy riêng `astro-media-cors`:
   - CORS: Allow origins = `https://<domain-app>`, `http://localhost:3000`; methods `GET, HEAD`; allow headers `*`;
     max-age 86400; *Origin override* = Yes.
   - (tuỳ chọn) thêm `Timing-Allow-Origin: *` để đo tải bằng Performance API.
8. **Compress objects automatically**: Yes.
9. **Price class**: *Use North America, Europe, Asia, Middle East, and Africa* (có edge ở Hà Nội/TP.HCM).
10. **Alternate domain (CNAME)**: `cdn.<domain-cua-ban>` + chứng chỉ ACM **ở region us-east-1** (bắt buộc với CloudFront).
    Sau khi tạo, thêm bản ghi DNS `CNAME cdn → dxxxx.cloudfront.net`.

**CORS ở S3** (vẫn cần, vì app tải texture với `crossOrigin="anonymous"` và `fetch` trong Web Worker):

```bash
aws s3api put-bucket-cors --bucket astro-edu-media --cors-configuration '{
  "CORSRules": [{
    "AllowedOrigins": ["https://<domain-app>", "http://localhost:3000"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 86400
  }]
}'
```

## 3. Trỏ app sang CDN

**Client (Render / hosting của client)**:

```
NEXT_PUBLIC_MEDIA_CDN=https://cdn.<domain-cua-ban>
```

Build lại client. Từ commit này, `resolveMediaUrl()` (`client/src/lib/apiConfig.ts`) tự đổi **mọi URL S3 tuyệt đối**
đang lưu trong DB/CMS (`https://astro-edu-media.s3.ap-southeast-1.amazonaws.com/...`) sang gốc CDN —
**không cần sửa dữ liệu trong Mongo**. Đường dẫn tương đối (`/textures/...`) vốn đã đi qua `NEXT_PUBLIC_MEDIA_CDN`.

**API (`services/api/.env` trên server)**:

```
MEDIA_CDN_URL=https://cdn.<domain-cua-ban>
```

(để URL file upload mới trả về dạng CDN).

CSP trong `client/next.config.js` đã cho phép `https:` ở `img-src`/`connect-src` → không cần sửa.

## 4. Kiểm tra

```bash
# Lần 1: Miss, lần 2: Hit. Phải có cache-control dài + access-control-allow-origin.
curl -sI -H "Origin: https://<domain-app>" https://cdn.<domain>/textures/8k_mars.jpg | grep -iE "x-cache|age|cache-control|access-control|content-encoding|content-type"
curl -sI -H "Origin: https://<domain-app>" https://cdn.<domain>/textures/8k_mars.jpg | grep -i x-cache   # → Hit from cloudfront
curl -sI https://cdn.<domain>/textures/ktx2-manifest.json -H "Accept-Encoding: br" | grep -i content-encoding  # → br
```

Trong app: DevTools → Network → lọc `cdn.` → cột *Size* hiện `(disk cache)` khi tải lại; không còn request nào
tới `*.s3.*.amazonaws.com`.

Sau 1–2 tuần chạy ổn, **chặn truy cập công khai** của bucket (S3 → Block all public access = On): chỉ CloudFront
(OAC) đọc được. Trước đó, kiểm tra không còn URL S3 cứng nào trong code (`grep -r "amazonaws.com" client/src`).

## 5. Để CDN không bao giờ là điểm nghẽn

1. **Bất biến + version trong tên file** (mục 1) → cache 1 năm ở trình duyệt *và* edge; invalidation chỉ dùng
   khi khẩn cấp (`aws cloudfront create-invalidation --distribution-id <ID> --paths "/textures/ktx2-manifest.json"`).
2. **Dùng KTX2 cho mọi texture lớn** (pipeline có sẵn: `<name>.lo.ktx2` khi xa, `<name>.ktx2` khi gần, liệt kê trong
   `textures/ktx2-manifest.json`). Ảnh CMS ở `showcase-entities/` hiện **chưa** có KTX2 → app giải mã JPG trong worker
   và thu về 4096 px; nên chuyển chúng sang `textures/` + KTX2 để nhẹ hơn nữa (ít VRAM, không cần giải mã).
3. **Kích thước hợp lý**: 8k chỉ cho Trái Đất/Mặt Trời/Sao Hỏa khi zoom sát; còn lại 2k–4k. GLB: nén Draco hoặc meshopt.
4. **Origin Shield + cache dài** → S3 gần như không bị gọi; không lo giới hạn 5.500 GET/giây/prefix của S3.
5. **Giám sát**: CloudFront → Monitoring: *Cache hit rate*, *4xx/5xx*, *Origin latency*. Đặt CloudWatch alarm khi
   5xx > 1% hoặc hit rate < 80%.
6. **(Tuỳ chọn) Static của Next.js** (`/_next/static`) cũng qua CloudFront: đặt `assetPrefix` = domain CDN thứ hai
   trỏ origin về hosting client. Chỉ cần khi người dùng ở xa server client.

## 6. Chi phí ước tính

CloudFront (châu Á): ~0,12 USD/GB đầu tiên, 1 TB/tháng đầu **miễn phí** (free tier vĩnh viễn của CloudFront).
Origin Shield: ~0,009 USD/10.000 request tới origin. Với cache hit 90%+, chi phí S3 GET giảm mạnh.

## 7. Việc còn biết trước

- Script Live2D `live2d/scripts/live2dcubismcore.min.js` đang bị CSP `script-src` chặn (lỗi có sẵn). Không nên mở
  `script-src` cho cả bucket (bucket chứa file người dùng upload). Nếu cần: thêm đúng đường dẫn
  `https://cdn.<domain>/live2d/scripts/` vào `script-src`, hoặc tự host file đó trong `client/public/`.
