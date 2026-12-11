# Bách khoa Hệ Mặt Trời + Đồ thị tri thức + Hiệu năng 3D

> Trạng thái: **đề xuất** (2026-12-11). Gốc: nhánh `backup/2026-12-07`.
> Phạm vi: (A) liên kết các thành phần, (B) biến `/explore` Hệ Mặt Trời thành bách khoa + hệ thống học, (C) hiệu năng khi lên hàng nghìn → hàng trăm nghìn vật thể. Tham chiếu: NASA Eyes on the Solar System (engine Pioneer), nhưng UX thân thiện hơn và mạnh về giáo dục.

---

## 0. Hiện trạng (tóm tắt audit)

**Liên kết.** Chỉ `entityId` (`planet-saturn`, `moon-titan`, `sc-cassini`) là khoá dùng nhất quán. Tam giác Explore ↔ Learning Path ↔ Gem nối tốt; Cosmo agent là "keo" chính. Phần còn lại nối mềm (keyword, URL, thời gian):

| Vấn đề | Bằng chứng |
|---|---|
| 181 bài LP đều `conceptIds:["astronomy_fundamentals"]` — concept **không tồn tại** | `services/api/data/learningPathDefault.json` |
| Chỉ 9/181 bài có `sceneContext` (4 entity), vài bài trỏ sai (bài Mặt Trời → `planet-earth`) | như trên |
| Đồ thị concept 323 nút, **0 cạnh** trong seed → star map không sáng | `services/api/data/concepts.json` |
| Entity → concept dựa keyword, chỉ 5/32 hint khớp id thật; client chép cứng bản sao | `data/showcaseEntityConceptHints.json`, `showcaseLearningBridge.ts` |
| Course lesson không có `conceptIds`/`sceneContext`, không vào RAG, không gem | `courses/models/Course.js` |
| Earth history (fossil, stage) không nối concept/entity; 2 cửa vào Earth trùng nhau | `?stage=` vs `?history=1` |
| Community post, calendar event, saved items không gắn entity/concept (calendar dùng URL string) | `Post.js`, `AstronomyEvent.lessonHref` |
| Search không phủ concept, entity, event | `app/search/page.tsx` |
| 75 entity **không có nội dung bách khoa** (`museumBlurbVi` trống), panel tự sinh blurb tiếng Anh | `showcaseCatalogBundle.json`, `resolveExplorePanelConfig.ts` |
| Seed không có recall quiz → mastery/spaced review không bao giờ kích hoạt | `recallQuizService.js` |
| Cosmo RAG không có dữ kiện thật về Hệ Mặt Trời (lesson body là template, concept/entity không index) | `services/ai/data/rag_index.json` |

**3D.** Không có đồng hồ mô phỏng (không ngày, không tua). Hành tinh vị trí giả (`Math.random()` phase, chu kỳ 12–85 s). Phần tử quỹ đạo JPL có nhưng không lan truyền theo ngày. Mỗi view một `<Canvas>`. Không instancing (trừ 1 lớp Points). Nút thắt cụ thể: xem §C.1.

---

## A. Lớp liên kết: Đồ thị tri thức (Knowledge Graph)

### A.1 Một hệ định danh chung (URN)

Mọi thứ học được/khám phá được có một URN:

```
entity:planet-saturn         concept:orbital_resonance     lesson:lp:<lessonId>
lesson:course:<slug>/<ls>    event:<eventId>               stage:<maStart>-<maEnd>
fossil-taxon:<phylum>        post:<postId>                 mission:cassini-huygens
article:planet-saturn        journey:saturn-rings          constellation:ori
```

`packages/contracts` thêm `urn.ts` (parse/format/validate + zod) dùng chung client, API, services/ai.

### A.2 Một bảng cạnh duy nhất

```js
// services/api/features/graph/models/KnowledgeEdge.js
{ from: 'lesson:lp:…', to: 'entity:moon-europa',
  type: 'about' | 'explains' | 'prerequisite' | 'partOf' | 'orbits'
      | 'visitedBy' | 'mentions' | 'illustrates' | 'relatedTo',
  source: 'cms' | 'scene' | 'derived' | 'ai-suggested',
  weight: 0..1, reviewed: Boolean, locale?: 'vi'|'en' }
```

- Thay các nguồn rời rạc hiện có (`panelConfig.conceptTagIds/lessonIds`, `sceneContext`, `showcaseEntityConceptHints.json`, `PlanetNarrative.linkedLessonIds`, `AstronomyEvent.exploreTarget`, `Post.learningLessonId`) bằng **projector** ghi vào `KnowledgeEdge`. Giữ trường cũ, đồ thị là chỉ mục hợp nhất → không phá dữ liệu.
- Cạnh `derived` sinh tự động: `orbits` từ catalog (moon → planet), `partOf` từ LP module/node, `prerequisite` từ concept.
- Cạnh `ai-suggested` (embedding similarity qua `services/embedding`) vào hàng chờ duyệt ở Studio, `reviewed:false` không hiện cho học viên.

### A.3 API + UI dùng chung

- `GET /api/graph/:urn/neighbors?types=&limit=` → nhóm theo loại (bài học, khái niệm, vật thể, sự kiện, thảo luận).
- `GET /api/graph/search?q=` → tìm kiếm hợp nhất (thay `/search` hiện tại).
- Component `<RelatedRail urn=…/>` đặt ở: panel 3D, bài LP, bài course, concept, post, sự kiện lịch, trang bách khoa. **Một component → mọi trang tự liên kết hai chiều.**
- `<ConceptTerm id>` inline: hover hiện định nghĩa ngắn, click mở concept; dùng trong bài học và bài bách khoa.
- Saved items, progress event, gem reason đều nhận URN → "Đã lưu" được cả vật thể, khái niệm, bài viết.

### A.4 Sửa dữ liệu đầu tiên (nhanh, tác động lớn)

1. Script `graph:backfill`: map 181 bài LP → concept thật + entity bằng embedding + luật từ khoá, xuất CSV để duyệt, rồi ghi `conceptIds`/`sceneContext`.
2. Seed cạnh `prerequisite`/`related` cho 323 concept (đã có `build-concept-prerequisites.js`, đưa vào seed).
3. Course lesson schema thêm `conceptIds`, `sceneContext` (dùng chung schema với LP).
4. Earth: gộp `?stage=` và `?history=1`; stage/fossil → cạnh `illustrates` tới concept địa chất/sinh học.

### A.5 Trạng thái P3 (2026-12-11) — đã làm

| Phần | Ở đâu |
|---|---|
| URN, `KnowledgeEdge`, projector, chỉ mục + hàng xóm + tìm kiếm (hàm thuần, dùng chung API/client/script) | `packages/contracts/src/{urn,knowledgeGraph,graphProjectors}.ts` |
| `/api/graph/neighbors`, `/search`, `/snapshot`, `/edges` (Studio) + model `KnowledgeEdge`; cache 5 phút, mỗi nguồn hỏng chỉ mất phần của nó | `services/api/features/graph/` |
| Backfill: 181/181 bài LP có concept thật (524 liên kết, bỏ `astronomy_fundamentals`), 75 bài có cảnh 3D (sửa bài Mặt Trời → `sun`); 517 cạnh prerequisite/related cho concept (không vòng) | `services/api/data/graph/*.json`, `scripts/graph-backfill.js` (`--apply-json` đã chạy; **DB đang chạy cần `--apply-db`**) |
| `<RelatedRail urn>`: API trước, lỗi thì snapshot tĩnh `public/data/graph/v1/graph.json` (627 node, 1535 cạnh, 29 KB gzip) | `client/src/features/graph/`, `npm run build:graph-snapshot` |
| Gắn ở: bài Lộ trình, bài Khóa học, panel thiên thể Explore, bản đồ sao (concept), chi tiết sự kiện lịch, bài thảo luận | — |

Chưa làm: hàng chờ duyệt `ai-suggested` trong Studio, `/search` dùng `/api/graph/search`, `<ConceptTerm>` inline, URN cho saved items / gem reason, nút Earth `stage`/fossil, chòm sao.

---

## B. Bách khoa Hệ Mặt Trời + hệ thống học

### B.1 Phạm vi nội dung (theo tầng, nạp dần)

| Tầng | Số lượng | Hiển thị | Nguồn |
|---|---|---|---|
| Mặt Trời, 8 hành tinh | 9 | globe đầy đủ, texture KTX2 | astronomy-engine (offline, chính xác) |
| Hành tinh lùn | ~9 (Pluto, Ceres, Eris, Haumea, Makemake, Gonggong, Quaoar, Sedna, Orcus) | globe/point | phần tử JPL SBDB |
| Vệ tinh | ~60 chính (đủ dữ kiện) → toàn bộ ~290 có tên | globe/point | phần tử trung bình + tốc độ thế kỷ |
| Tiểu hành tinh/sao chổi nổi bật | ~200 (có bài bách khoa) | point → model | SBDB |
| Vành đai chính, NEO, TNO | 10k → 100k+ | **điểm GPU**, lan truyền Kepler trong shader | SBDB bulk export |
| Tàu vũ trụ & sứ mệnh | ~40 (đã có 29) | model + quỹ đạo thật theo thời gian | Horizons vectors, nén offline |
| Vành đai, đuôi sao chổi, gió Mặt Trời, heliopause | hiện tượng | shader | — |

### B.2 Mô hình nội dung: Bài bách khoa (`article:<entityId>`)

```
infobox   : dữ kiện có cấu trúc (bán kính, khối lượng, chu kỳ, nhiệt độ, khí quyển, phát hiện…)
            luôn kèm "so với Trái Đất" (×, %)  — tự sinh từ dữ liệu, không viết tay
sections  : dùng lại lessonSectionSchema (richtext/3d/slider/chart/math)
depths    : beginner | explorer | researcher  (cùng 3 tầng như Learning Path)
timeline  : các mốc khám phá + sứ mệnh  → mỗi mốc là một "khoảnh khắc 3D" (date + camera)
gallery   : ảnh NASA/ESA public domain, ghi nguồn
graph     : cạnh concept/lesson/mission (lấy từ §A, không lưu trùng)
checks    : 3–5 câu hỏi recall cho mỗi depth (mở khoá mastery + spaced review)
```

Studio: mở rộng `/studio/showcase-entities` thành trình soạn bài bách khoa; có nút "AI soạn nháp từ dữ kiện" (Cosmo + dữ liệu cấu trúc), người duyệt trước khi xuất bản.

### B.3 Bốn cách tiếp cận cho người học

NASA Eyes mạnh ở *khám phá tự do* nhưng người mới dễ lạc. Ta giữ khám phá tự do và thêm ba lối vào có dẫn dắt, **cùng dùng một cảnh 3D**:

1. **Khám phá (Explore).** Như Eyes: bay tự do, đồng hồ thời gian, chọn vật thể. Khác Eyes:
   - Lớp "Tôi đang nhìn gì?": chú thích tự động các thứ trên màn hình (quỹ đạo nào, vì sao vật này sáng).
   - Nút chuyển **tỷ lệ thật ↔ tỷ lệ dễ nhìn**, có hoạt ảnh và một câu giải thích vì sao vũ trụ "trống".
   - Mọi con số đi kèm so sánh với Trái Đất.
2. **Bách khoa (Encyclopedia).** Trang `/encyclopedia/[entityId]` đọc được như Wikipedia nhưng có cửa sổ 3D sống ở đầu trang (cùng Canvas, không tải lại). Đồng thời là panel trượt trong Explore. Có công cụ **So sánh** 2–4 vật thể (kích thước đặt cạnh nhau, bảng dữ kiện, quỹ đạo chồng nhau).
3. **Hành trình (Journeys).** Tour kể chuyện có camera + thời gian, ví dụ "Voyager 2 – Grand Tour 1977–1989" hoặc "Vì sao sao Kim nóng hơn sao Thủy?". Mỗi bước gồm một đoạn giải thích, một tương tác (kéo thời gian, đổi tỷ lệ) và một câu hỏi checkpoint. Mở rộng từ `stories.waypoints` hiện có bằng `date`, `timeRate`, `section`, `check`.
4. **Câu hỏi (Question-first).** Lối vào bằng câu hỏi tò mò ("Mặt Trăng có quay không?"). Câu hỏi là nút trong đồ thị, nối tới concept, bài bách khoa và một khoảnh khắc 3D trả lời nó. Cosmo trả lời bằng cách **điều khiển cảnh 3D** thay vì chỉ viết chữ.

Lộ trình học (Learning Path module 4 `solar-system`) dùng lại 4 thành phần này: mỗi node gắn một hành trình + vài bài bách khoa + concept. Không còn bài template chung chung.

### B.4 Tiến độ và động lực

- **Hộ chiếu Hệ Mặt Trời:** sưu tầm vật thể (đã thăm 3D, đã đọc bài, đã qua checkpoint). Dùng `UserProgress.solarJourneyCompletedMilestoneIds` hiện bị bỏ trống.
- Mastery theo concept (đã có `ConceptLearningState`), lấy nguồn từ checkpoint của hành trình và bách khoa. Spaced review được kích hoạt nhờ đã có câu hỏi.
- Gem: dùng lại `rewardEngine`, thêm lý do `journey_completed`, `article_depth_completed`, `comparison_made`.
- Lịch thiên văn: sự kiện thật (nhật thực, giao hội) → nút "Xem trong 3D" nhảy đúng ngày giờ.

---

## C. Hiệu năng: học theo cách NASA Eyes (Pioneer)

### C.1 Sửa nút thắt hiện tại (nhanh, ít rủi ro)

| # | Vấn đề | Sửa |
|---|---|---|
| 1 | `cameraDistanceToSun` ghi vào zustand khi zoom → re-render cả cây | đọc qua ref/`subscribe` không re-render; chỉ phát khi qua ngưỡng LOD |
| 2 | `OrbitPath` nhận `data={{…}}` inline → tạo lại geometry mỗi render, **rò rỉ** | memo theo id + `dispose()` |
| 3 | `FadedLocalEllipticOrbit` giải lại Kepler + `setFromPoints` mỗi frame | tính một lần trong hệ toạ độ hành tinh mẹ, chỉ dịch `group.position` |
| 4 | `computeOrbitalPosition` cấp phát 3 `Vector3` mỗi lần gọi | dùng scratch vector |
| 5 | `setState` trong `useFrame` (`planetBodies.tsx`, `ShowcaseScene.tsx`) | ghi trực tiếp vào material/ref |
| 6 | `computeBoundingSphere()` mỗi frame dù `frustumCulled={false}` | bỏ |
| 7 | `Array.find` trong vòng lọc | `Map` theo id |
| 8 | Sphere 96×96 cho mọi hành tinh | LOD hình học 16/32/64/128 theo pixel |
| 9 | Hành tinh đi đường riêng, ngoài hệ entity/LOD | gộp vào một hệ |
| 10 | Mỗi view một Canvas | một Canvas bền vững + scene registry. Nhánh `claude/project-thread-3lhn0g` (commit `aa6c187`) **đã làm việc này nhưng chưa merge** vào backup |

### C.2 Kiến trúc mới

1. **Đồng hồ mô phỏng (`SimClock`).** Nằm ngoài React: `et` tính bằng giây TDB từ J2000, có `rate`, `paused`. Mọi vị trí là hàm thuần `pos(id, et)`. Có thanh thời gian UI: hôm nay, ±rate, nhảy tới sự kiện.
2. **Ephemeris theo tầng** (như Eyes: chỉ tải dữ liệu cho khoảng thời gian đang xem):
   - Hành tinh, Mặt Trăng: `astronomy-engine` (VSOP87 rút gọn), trên CPU, 9 lần gọi mỗi frame.
   - Vệ tinh, hành tinh lùn: phần tử trung bình + tốc độ thế kỷ, Kepler trên CPU dùng typed array.
   - Tàu vũ trụ: build offline từ Horizons VECTORS thành **đa thức Chebyshev từng đoạn** (giống SPK type 2), file nhị phân nhỏ cho mỗi sứ mệnh, tải khi cần, nội suy O(1).
   - Hàng chục nghìn tiểu hành tinh: phần tử Kepler đóng gói thành `Float32Array` attribute, **giải Kepler trong vertex shader** với uniform `et`. 100k vật thể = 1 draw call, 0 chi phí CPU.
3. **Floating origin / relative-to-eye.** Vị trí lưu bằng `Float64Array` (km). Mỗi frame trừ vị trí camera trên CPU rồi mới đưa xuống float32. Đây là thứ cho phép Eyes dùng **tỷ lệ thật** mà không rung. Kèm logarithmic depth buffer.
4. **Vòng lặp hệ thống duy nhất.** Một `useFrame` cho cả cảnh (ECS nhẹ: mảng vị trí, tier LOD, độ mờ). Bỏ `useFrame` trên từng vật thể.
5. **Render theo lô:**
   - Globe xa thành impostor `InstancedMesh`.
   - Quỹ đạo gom vào một `LineSegments` cho mỗi nhóm, mờ dần trong shader theo khoảng cách camera.
   - Tối đa N globe đầy đủ, M model (giữ hệ LOD và ngân sách hiện có).
6. **Nhãn.** Bỏ drei `<Html>` cho từng vật thể. Dùng một lớp nhãn SDF instanced (troika-three-text hoặc atlas tự build). Việc chống chồng nhãn (declutter) và xếp ưu tiên chạy trong **Web Worker**.
7. **Picking.** Tiểu hành tinh dùng GPU id buffer hoặc lưới không gian trong worker, không raycast trên 100k điểm.
8. **Tài nguyên.** KTX2 lo → hi (đã có). Thêm streaming theo khoảng cách. Texture rất lớn (Trái Đất, Mặt Trăng, Sao Hỏa) chuyển dần sang tile (giai đoạn sau).
9. **Ngân sách và đo.** Mục tiêu: 60 fps trên laptop iGPU với 50k điểm, 120 nhãn, 6 model; < 2 ms JS mỗi frame. Thêm `?stress=` vào CI với Playwright + `ShowcasePerfHud` để chặn hồi quy.

### C.3 Tải texture / model 3D từ CDN (đo trên bucket prod, 2026-12-11)

**Hiện trạng đo được** (`astro-edu-media.s3.ap-southeast-1.amazonaws.com`):

| Vấn đề | Số đo / bằng chứng | Hậu quả |
|---|---|---|
| Đọc thẳng S3, không qua CloudFront | host `s3.ap-southeast-1` | không có edge cache; người dùng xa Singapore chậm |
| Không có `Cache-Control` | header trả về không có | trình duyệt chỉ cache theo heuristic, hay tải lại |
| `textures/ktx2-manifest.json` → **403** | `AccessDenied` | đường KTX2 (đã code sẵn) **không bao giờ chạy** → luôn dùng JPG |
| Texture mặc định là **8k JPG** | Trái Đất 4,5 MB, Mặt Trời 3,7 MB; Sao Thuỷ 8k mất 3,5 s | mỗi texture 8k giải nén ≈ 128 MB VRAM (+mipmap ≈ 170 MB), decode trên main thread → giật |
| Tải ngay khi mount, kể cả hành tinh đang là chấm xa | Sao Thuỷ 8k tải lúc đang focus Trái Đất | tốn băng thông + VRAM vô ích |
| Không có `Timing-Allow-Origin` | Resource Timing trả size 0 | không đo được tải thật từ client |

**NASA Eyes (engine Pioneer) giải quyết thế nào:**
1. **Không bao giờ tải ảnh to ngay.** Mỗi thiên thể có placeholder (màu/ảnh rất nhỏ), rồi tải dần theo kích thước trên màn hình.
2. **Texture chia ô (tiled) theo cây quadtree trên khối cầu**, giống bản đồ web: xa thì vài ô độ phân giải thấp, lại gần thì chỉ tải các ô đang nhìn thấy ở mức chi tiết cao. Không có ô nào vượt ~512 px, nên không có texture 8k nguyên khối.
3. **Hàng đợi tải có ưu tiên**: vật đang focus > vật lớn trên màn hình > vật xa; giới hạn số request song song; huỷ request khi vật ra khỏi tầm nhìn.
4. **Ngân sách bộ nhớ + LRU**: giải phóng texture/model không dùng.
5. **Tài nguyên tĩnh có version + cache lâu trên CDN.**

**Áp dụng cho ASTRO_EDU (theo thứ tự lợi ích / công sức):**

| # | Việc | Ai làm | Tác động |
|---|---|---|---|
| 1 | Đặt CloudFront trước bucket; `Cache-Control: public, max-age=31536000, immutable` cho `textures/`, `models/`; thêm `Timing-Allow-Origin: *` | hạ tầng (AWS) | tải lần 2 ≈ 0, nhanh ở mọi vùng |
| 2 | Sửa 403 của `ktx2-manifest.json` (upload lại / public-read) | hạ tầng | bật ngay đường KTX2 đã code: VRAM giảm 4–8×, transcode trong worker |
| 3 | Sinh **bậc texture**: 256 → 1k → 2k (KTX2 UASTC/ETC1S có mipmap); 8k chỉ cho Trái Đất/Mặt Trăng/Sao Hoả và chỉ dạng ô | script `optimize:textures` (gltf-transform/ktx) | tải đầu < 1 MB cho cả hệ |
| 4 | **Tải theo nhu cầu**: hành tinh ở tier `point/icon` không tải texture; tier `globe` tải 1k; khi chiếm > ~600 px thì tải 2k | client (`planetTextureQuality.ts`, LOD sẵn có) | bỏ ~10 MB tải thừa lúc vào trang |
| 5 | Hàng đợi tải ưu tiên + giới hạn 4 request + huỷ khi rời tầm nhìn; ngân sách VRAM + LRU cho texture (GLTF đã có ref-count) | client | không giật khi bay nhanh |
| 6 | Model `.glb`: meshopt + texture KTX2 + 2–3 mức LOD (gltf-transform `simplify`); tải model chỉ ở tier `model` (đã có) | script + client | model nhẹ 5–10× |
| 7 | Texture ô (quadtree) cho Trái Đất/Mặt Trăng/Sao Hoả khi bay sát | client (giai đoạn sau, P6) | chi tiết 8k+ mà chỉ tải phần đang nhìn |
| 8 | Test với CDN thật: `NEXT_PUBLIC_MEDIA_CDN` trong `.env.local`, đo bằng Network throttling "Fast 4G" | dev | đo đúng như prod |

---

## D. Lộ trình triển khai

| Pha | Nội dung | Kết quả kiểm chứng được |
|---|---|---|
| **P0** (1–2 ngày) | Merge `claude/project-thread-3lhn0g`, `fix-scroll-zoom`; sửa §C.1 #1–7 | perf HUD: JS/frame giảm, không rò geometry |
| **P1** | `SimClock` + astronomy-engine cho hành tinh + thanh thời gian; vị trí thật theo ngày | Sao Mộc/Sao Thổ đúng vị trí ngày 2026-12-11 (đối chiếu Horizons) |
| **P2** | Lớp điểm GPU-Kepler + dữ liệu SBDB (10k → 100k); nhãn SDF + declutter worker | `?stress=100000` ≥ 50 fps |
| **P3** | URN + `KnowledgeEdge` + projector + `/api/graph` + `<RelatedRail>`; backfill LP | mọi trang có "Liên quan" hai chiều; star map sáng |
| **P4** | Trang/Panel bách khoa + So sánh; soạn 9 bài đầu (Mặt Trời + 8 hành tinh) đủ 3 depth + checkpoint | mastery/spaced review chạy thật |
| **P5** | Hành trình (Journeys) có thời gian; Grand Tour Voyager, quỹ đạo tàu Chebyshev | 3 hành trình chạy hết, có checkpoint |
| **P6** | Floating origin + tỷ lệ thật; Cosmo điều khiển cảnh; index bách khoa vào RAG | chuyển tỷ lệ mượt, Cosmo trả lời có dẫn nguồn |
