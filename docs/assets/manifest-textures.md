# Manifest textures NASA (đã chuẩn bị, CHƯA lên S3)

Thư mục tạm chứa file: `C:\Users\ADMIN\.kiro\crew\scratch\7ae75353\tex\upload`

Upload bị rule bảo mật chặn, nên người dùng cần tự chạy lệnh ở cuối. Chưa có file nào lên S3.

| Tên | Key S3 | Kích thước ảnh | Nguồn URL | Giấy phép | Trạng thái |
|---|---|---|---|---|---|
| mercury_nasa.jpg | textures/nasa/mercury_nasa.jpg | 2048x1024 (852 KB) | https://www.solarsystemscope.com/textures/download/2k_mercury.jpg | CC BY 4.0, Solar System Scope (dựa trên dữ liệu NASA) | chưa lên |
| mars_nasa.jpg | textures/nasa/mars_nasa.jpg | 2048x1024 (733 KB) | https://www.solarsystemscope.com/textures/download/2k_mars.jpg | CC BY 4.0, Solar System Scope | chưa lên |
| sun_nasa.jpg | textures/nasa/sun_nasa.jpg | 2048x1024 (803 KB) | https://www.solarsystemscope.com/textures/download/2k_sun.jpg | CC BY 4.0, Solar System Scope | chưa lên |
| earth_clouds_nasa.jpg | textures/nasa/earth_clouds_nasa.jpg | 2048x1024 (943 KB) | https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg | CC BY 4.0, Solar System Scope | chưa lên |
| earth_night_nasa.jpg | textures/nasa/earth_night_nasa.jpg | 2048x1024 (249 KB) | https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg | CC BY 4.0, Solar System Scope | chưa lên |
| ceres_nasa.jpg | textures/nasa/ceres_nasa.jpg | 2048x1024 (726 KB) | https://planetarymaps.usgs.gov/mosaic/Ceres_Dawn_FC_DLR_global_20ppd_Oct2015.tif (NASA Dawn / DLR, USGS Astrogeology); thu nhỏ từ 7383x3691, xám, lưu jpg | Public domain (NASA/USGS) | chưa lên |

Ghi nguồn khi dùng bản Solar System Scope: "Textures by Solar System Scope (solarsystemscope.com), CC BY 4.0".

## Bỏ qua
- eris, haumea, makemake: bản Solar System Scope tên "fictional" (ảnh vẽ, không có ảnh thật). Trái yêu cầu.
- vesta: chưa tìm được bản equirectangular thật trong thời gian cho phép.
- amalthea, hyperion, phoebe, nereid, proteus: chưa tìm được bản equirectangular thật.
- Độ cao Mặt Trăng và Sao Hỏa, vòng Sao Mộc và Sao Thiên Vương: chưa tìm được nguồn đúng định dạng.
- moon, jupiter, venus: đã có trên S3, không tải lại.

## Lệnh upload (người dùng chạy trong PowerShell)

```
cd C:\Users\ADMIN\.kiro\crew\scratch\7ae75353\tex\upload
foreach ($f in 'mercury','mars','sun','earth_clouds','earth_night','ceres') { aws s3 cp "$($f)_nasa.jpg" "s3://astro-edu-media/textures/nasa/$($f)_nasa.jpg" --region ap-southeast-1 --content-type image/jpeg }
aws s3 ls s3://astro-edu-media/textures/nasa/ --region ap-southeast-1
```

Trước khi chạy, các tên trên chưa có trong bucket (đã kiểm bằng `aws s3 ls`), nên không ghi đè gì.
