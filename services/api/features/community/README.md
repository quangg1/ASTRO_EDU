# community

HTTP: `/api/forums`, `/api/posts`, `/api/comments`, `/api/news`, `/api/community`.

Public reads: `communityReadService`, `forumBootstrapService.ensureCohortForum`.

FE mirror: `client/src/features/community/public.ts`.

## Tin thiên văn (news pipeline)

`services/newsCrawlService.js` — chạy mỗi 24h (`jobs/newsCrawlScheduler.js`), thủ công: `npm run crawl-news`.

1. Feed: `constants/newsSources.js` (APOD Basic, NASA JPL, ESA, ESO, ESA/Webb, ESA/Hubble, Universe Today,
   Space.com) hoặc env `CRAWL_RSS_FEEDS`. Mỗi feed lấy tối đa `CRAWL_MAX_PER_FEED` tin mới.
2. APOD trích riêng (`lib/newsExtract.extractApodItem`): tiêu đề, ảnh (resize qua `dynamicimage`) / video,
   đoạn Explanation, credit — không cào cả trang.
3. Chống trùng: `sourceUrl`, `canonicalUrl` (bỏ utm/www/`/`), `dedupeKey` (tiêu đề rút gọn).
4. Trang gốc (nếu thiếu ảnh / phút đọc): og:image + văn bản Readability (chỉ để ước lượng phút đọc và
   làm đầu vào tóm tắt, không lưu).
5. Lớp tiếng Việt (`services/newsLocalizationService.js` + `lib/ai/tasks/summarizeNewsVi.js`): `titleVi`,
   `summaryVi`, `topics` — gọi Neon AI Gateway theo lô; lỗi → giữ tiếng Anh, `viAttempts++`, tối đa 3 lần.
   Mỗi lần crawl cũng bù cho tin cũ chưa có tiếng Việt (`NEWS_AI_MAX_PER_RUN`).

Dry-run (không DB): `node scripts/news-dry-run.js --max 3`.

| Env | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `CRAWL_RSS_FEEDS` | registry | URL feed, phân tách bằng dấu phẩy / xuống dòng |
| `CRAWL_MAX_ITEMS` | 25 | Tổng tin mới mỗi lần |
| `CRAWL_MAX_PER_FEED` | 4 | Tin mới tối đa mỗi feed (APOD/Webb/Hubble: 2) |
| `CRAWL_FETCH_PAGE_META` | true | Đọc trang gốc khi thiếu ảnh / phút đọc |
| `CRAWL_DELAY_MS` | 900 | Nghỉ giữa các lần tải trang gốc |
| `NEWS_AI_ENABLED` | true | Tắt hẳn lớp tiếng Việt |
| `NEWS_AI_PROVIDERS` | `neon,groq` | Thứ tự provider |
| `NEON_AI_GATEWAY_BASE_URL` / `NEON_AI_GATEWAY_TOKEN` | — | Bắt buộc cho provider `neon` |
| `NEON_AI_MODELS` | `kimi-k3-1-pro-fast` | CSV, thử lần lượt |
| `NEON_AI_REASONING_EFFORT` | `low` | `off` để không gửi (model suy luận cần `low`) |
| `NEWS_AI_BATCH_SIZE` | 4 | Số bài mỗi lần gọi model |
| `NEWS_AI_MAX_PER_RUN` | 24 | Số tin cũ được bù tiếng Việt mỗi lần |
| `NEWS_AI_TIMEOUT_MS` | 60000 | Timeout mỗi lần gọi |
