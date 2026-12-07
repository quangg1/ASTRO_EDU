# Manifest: mô hình 3D thiên thể nhỏ

Đích: `s3://astro-edu-media/models/small-bodies/` (ap-southeast-1, profile default).
**Trạng thái: CHƯA LÊN S3.** Upload bị rule bảo mật chặn, người dùng chạy lệnh ở cuối file.
Thư mục file đã chuẩn bị: `C:\Users\ADMIN\.kiro\crew\scratch\48b8620c\sb\out`
Tất cả: glb, nén Draco (KHR_draco_mesh_compression), dưới 10 MB. Chưa có texture, chỉ hình học và normal.

## File sẵn sàng (chưa lên)

| Tên | Key S3 đích | Kích thước (byte) | Nguồn URL | Giấy phép | Tác giả | Trạng thái |
|---|---|---|---|---|---|---|
| Bennu | models/small-bodies/bennu.glb | 41736 | https://science.nasa.gov/3d-resources/1999-rq36-asteroid/ (file `1999 RQ36 asteroid.glb`, cũng có trong https://github.com/nasa/NASA-3D-Resources) | NASA, không bản quyền (public domain) | NASA | chưa lên |
| Itokawa | models/small-bodies/itokawa.glb | 165364 | https://github.com/nasa/NASA-3D-Resources `3D Printing/Asteroid 25143 Itokawa/Asteroid 25143 Itokawa.stl` (STL, đã đổi sang glb, giảm còn khoảng 200k tam giác) | NASA, không bản quyền | NASA | chưa lên |
| Eros | models/small-bodies/eros.glb | 162080 | https://github.com/nasa/NASA-3D-Resources `3D Printing/Asteroid 433 Eros/Asteroid 433 Eros.stl` (giảm còn khoảng 200k tam giác) | NASA, không bản quyền | NASA | chưa lên |
| Vesta | models/small-bodies/vesta.glb | 212124 | https://github.com/nasa/NASA-3D-Resources `3D Printing/Asteroid 4 Vesta (B)/Asteroid 4 Vesta (B).stl` (807k tam giác, giảm mạnh) | NASA, không bản quyền | NASA | chưa lên |
| Toutatis (thêm) | models/small-bodies/toutatis.glb | 36272 | https://github.com/nasa/NASA-3D-Resources `3D Printing/Asteroid 4179 Toutatis/Asteroid 4179 Toutatis.stl` | NASA, không bản quyền | NASA | chưa lên |
| Kleopatra (thêm) | models/small-bodies/kleopatra.glb | 13528 | https://github.com/nasa/NASA-3D-Resources `3D Printing/Asteroid 216 Kleopatra/Asteroid 216 Kleopatra.stl` | NASA, không bản quyền | NASA | chưa lên |

Ghi chú: Bennu là tên khác của 1999 RQ36. Kích thước trên là kích thước file local, chưa kiểm bằng `aws s3 ls` vì chưa upload.

## Bỏ qua và lý do

| Thiên thể | Lý do |
|---|---|
| Tempel 1 | Đã có ở `showcase-entities/comet-tempel1`, theo yêu cầu không tải lại. |
| Phobos, Deimos | NASA chỉ có texture ảnh (jpg/tif), không có lưới 3D. |
| Ryugu, Ceres, Halley, 67P/Churyumov-Gerasimenko, Arrokoth | Không có mô hình trong NASA-3D-Resources hay trang 3d-resources. Sketchfab (CC0 hoặc CC BY) cần đăng nhập/token để tải, chưa có token, chưa tìm. Cần làm tiếp nếu muốn. |

## Lệnh upload (người dùng chạy)

```powershell
$d = "C:\Users\ADMIN\.kiro\crew\scratch\48b8620c\sb\out"
foreach ($f in Get-ChildItem "$d\*.glb") {
  aws s3 cp $f.FullName "s3://astro-edu-media/models/small-bodies/$($f.Name)" --profile default --region ap-southeast-1
}
aws s3 ls s3://astro-edu-media/models/small-bodies/ --profile default --region ap-southeast-1
```

Lúc kiểm trước đó, thư mục `models/small-bodies/` chưa có file nào, nên lệnh trên không ghi đè gì.
