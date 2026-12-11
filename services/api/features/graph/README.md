# Graph Feature (đồ thị tri thức)

Ownership:

- `KnowledgeEdge` — cạnh do Studio (cms) hoặc máy (ai-suggested, cần duyệt) thêm.
- Chỉ mục hợp nhất `/api/graph/*`: projector (packages/contracts `graphProjectors.ts`) đọc concept,
  lộ trình, catalog 3D, bài khóa học, lịch thiên văn, thảo luận → node + cạnh; trường cũ giữ nguyên.

API:

- `GET /api/graph/neighbors?urn=&kinds=&types=&limit=` — hàng xóm nhóm theo loại.
- `GET /api/graph/search?q=&kinds=&limit=` — tìm kiếm hợp nhất (bỏ dấu).
- `GET /api/graph/snapshot` — toàn bộ đồ thị.
- `GET|POST|DELETE /api/graph/edges` (teacher/admin) — cạnh lưu tay.

Dữ liệu seed: `data/graph/` (bảng ánh xạ bài học, cạnh concept, bản sao catalog) và
`scripts/graph-backfill.js`. Thiết kế: docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.
