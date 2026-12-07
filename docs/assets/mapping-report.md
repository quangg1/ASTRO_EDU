# Báo cáo nối asset vào catalog

File sửa: `client/src/data/showcaseCatalogBundle.json` (không commit, không push, không upload S3).

## Đã thêm

**Tàu vũ trụ, vào cả `catalog` và `orbits`** (id `sc-<tên>`, `modelPath` `/models/nasa/<tên>_nasa.glb`, scale 0.1, xoay `[0, 90, 0]`):
- Quanh Earth: hubble, dscovr
- Quanh Mars: mro, mars_odyssey, mars_global_surveyor
- Quanh Venus: magellan
- Quanh Mercury: messenger
- Quanh Mặt Trăng: lro, ladee. Dùng `parentShowcaseEntityId: "moon-luna"` (cách Charon quanh Pluto). Catalog ghi `linkedPlanetName: Earth`.
- Quanh Mặt Trời (distance/period/phaseDeg/inclinationDeg/ascendingNodeDeg như voyager): parker_solar_probe, osiris_rex, dawn, deep_space_1, stardust

**Chỉ vào `catalog`, không vào `orbits`** (không có quỹ đạo thật): perseverance, ingenuity (Mars), apollo_lunar_module (Earth). Kiểu `NasaCatalogItem` không có `modelPath`, nên ba mục này hiện trong danh sách nhưng chưa có model 3D trong scene.

**Tiểu hành tinh** (group `dwarf_asteroids`, `modelPath` `/models/small-bodies/<tên>.glb`):
- asteroid-bennu có sẵn: thêm `modelPath`.
- Mới (catalog và orbits): asteroid-eros, itokawa, vesta, toutatis, kleopatra. Quỹ đạo là số liệu nén, gần đúng, theo mẫu Bennu/Ceres, không phải thiên văn thật.

**Ảnh phủ**: dwarf-ceres có `texturePath` `/textures/nasa/ceres_nasa.jpg` (ở catalog và orbits).

## Bỏ qua

| Mục | Lý do |
|---|---|
| mercury, mars, sun, earth_clouds, earth_night texture | Code đã dùng bản 8k trong `solarSystemData.ts` (`${T}/8k_*.jpg`) và `Earth.tsx`. Đổi sang bản 2k mới sẽ làm xấu đi, và không có chỗ gắn sạch cho mây/đêm ngoài `Earth.tsx`. |
| Curiosity, New Horizons, Europa Clipper, Orion | Manifest ghi chưa có glb. |
| Eris, Haumea, Makemake, Vesta (ảnh phủ) | Manifest ghi chưa có ảnh thật. |

## Kiểm

- `JSON.parse` bằng node: OK. Không có BOM, giữ một dòng mỗi mục.
- `catalog` 75 mục, `orbits` 64 mục. Không trùng id. Mọi id trong `orbits` đều có trong `catalog`.
- `npx tsc --noEmit` trong `client`: exit 0, không lỗi.
- Đọc lại diff: 46 dòng thêm, 5 dòng sửa, không phá mục cũ.
- Chưa mở UI bằng trình duyệt (file chưa lên S3).

## Rủi ro 404 trước khi upload

- **Texture (ảnh)**: an toàn. `loadShowcaseDiffuseTexture` trả `null` khi lỗi, quả cầu dùng màu `color`. Ceres hiện màu xám cho tới khi có file.
- **Model glb: RỦI RO CAO.** `ShowcaseModelEntityMesh` gọi `useGLTF(url)`, không có try/catch hay ErrorBoundary quanh nó trong `ShowcaseEntityLayer` / `ShowcaseEntityMesh`. File 404 làm hook ném lỗi. Lỗi lên tới `ErrorBoundaryWrap` ở `app/layout.tsx` và có thể làm hỏng cả trang khi người dùng focus hệ có mục đó (LOD cho tier model). Mức độ chưa chạy thử.
- Khuyến nghị: upload xong rồi mới merge/deploy catalog này. Hoặc thêm ErrorBoundary quanh `ShowcaseModelEntityMesh` (chưa làm, ngoài phạm vi).
- Key S3 cần có: 17 file `models/nasa/*_nasa.glb`, 6 file `models/small-bodies/*.glb`, `textures/nasa/ceres_nasa.jpg`. Các tàu mới trong catalog chưa có file: perseverance, ingenuity, apollo_lunar_module chỉ cần file khi sau này thêm vào orbits.
- Ghi chú: `git status` còn `client/scripts/route-inventory.json` và `packages/contracts/dist/*` đang bị sửa. Đây không phải do việc này (chỉ có `showcaseCatalogBundle.json` do tôi sửa).
