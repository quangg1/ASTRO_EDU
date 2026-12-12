# Astronomy Calendar



Lịch sự kiện thiên văn — **nguồn công khai: MongoDB (published)**, compute chỉ dùng **import gợi ý** qua admin.



## Kiến trúc



| Thành phần | Mô tả |

|------------|--------|

| `models/AstronomyEvent.js` | Sự kiện biên tập: `draft` → `review` → `published` |

| `models/AstronomyEventReminder.js` | Nhắc nhở trước đỉnh (24h) |

| `models/UserAstronomyEventEngagement.js` | Remind / check-in / gem |

| `lib/generateCalendarEvents.js` | Gợi ý từ astronomy-engine + IAU meteors (admin import) |

| `jobs/reminderScheduler.js` | Cron 15 phút → notification + WS |



Bootstrap: nếu chưa có sự kiện `published`, server tự import + publish 365 ngày.



## API công khai



```

GET /api/astronomy-calendar/tonight

GET /api/astronomy-calendar/upcoming?days=90

GET /api/astronomy-calendar/month?year=2026&month=8

GET /api/astronomy-calendar/featured

GET /api/astronomy-calendar/weather

POST /api/astronomy-calendar/events/:eventId/remind   (auth)

POST /api/astronomy-calendar/events/:eventId/check-in (auth, trong khung sự kiện → gem)

```



## Admin (`/api/admin/astronomy-calendar`, scope `system`)



- `GET /` — danh sách

- `POST /import-suggestions` — `{ days, publish }`

- `POST /`, `PATCH /:id`, `POST /:id/publish`, `DELETE /:id`



## Client



- `/calendar` — Lịch Thiên Văn (timeline mobile, lưới tháng desktop, filter, urgency, moon strip)

- Dashboard: `TonightSkyPanel` + urgency teaser

- Explore Sky HUD: subset + link `/calendar`

- Admin UI: `/admin/astronomy-calendar`



## Gem



- Reason: `astronomy_event_observed` (20 gem base, seasonal multiplier)

- Idempotent theo `entityId` = `eventId`


## Thông tin quan sát & minh hoạ (12/2026)

- `lib/observingDetails.js` — mỗi sự kiện khi phục vụ được gắn `observing` (tính theo `preset`/`lat`/`lon`, không lưu DB):
  giờ đỉnh (giờ VN), `visibility` (visible/partly/not_visible/educational), giờ xem tốt nhất, hướng & độ cao,
  Mặt Trăng (độ sáng, ảnh hưởng), `howToWatchVi`, `facts`, link La bàn đúng giờ (`skyHref`) và `visual`
  (hình học để client vẽ SVG: pha trăng + góc rìa sáng, bóng Trái Đất + đường đi Mặt Trăng, đĩa nhật thực,
  điểm tỏa sao băng + biểu đồ độ cao, vị trí hành tinh trên chân trời).
- `/tonight` trả thêm `sky` (Mặt Trăng & hành tinh đêm nay) — `computeTonightSky`.
- Mưa sao băng: giờ cực đại tính lại hằng năm từ λ☉ (J2000) của IMO Working List (`data/meteorShowers.json`).
- Nhật thực: sinh theo toàn cầu (kể cả khi VN không thấy), chi tiết địa phương tính theo vị trí.
- Hành tinh: xung đối (Hỏa/Mộc/Thổ), elongation lớn nhất (Thủy/Kim), giao hội hành tinh < 2°.
- Kiểm tra không ghi DB: `node scripts/print-astronomy-calendar.js --details [--preset hcm] [--from …] [--to …]`.
- Sự kiện mới (Eta Aquariids, Leonids, hành tinh, nhật thực toàn cầu…) chỉ xuất hiện công khai sau khi admin
  chạy **Import gợi ý** (`POST /api/admin/astronomy-calendar/import-suggestions` với `{ days: 365, publish: true }`).
