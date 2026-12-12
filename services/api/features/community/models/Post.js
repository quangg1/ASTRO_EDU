const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  forumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Forum', required: true },
  authorId: { type: String, required: true },
  authorName: { type: String, default: '' },
  title: { type: String, required: true },
  content: { type: String, default: '' },
  courseId: { type: String, default: null },
  courseSlug: { type: String, default: null },
  lessonSlug: { type: String, default: null },
  /** course | learning-path — nguồn câu hỏi học tập */
  pathSource: { type: String, enum: ['course', 'learning-path'], default: null },
  /** Nhãn hiển thị: "Khóa X · Bài Y" hoặc "Mô-đun · Node · Bài" */
  contextTitle: { type: String, default: null },
  learningModuleId: { type: String, default: null },
  learningNodeId: { type: String, default: null },
  learningLessonId: { type: String, default: null },
  sourceUrl: { type: String, default: null },
  sourceName: { type: String, default: null },
  publishedAt: { type: Date, default: null },
  imageUrl: { type: String, default: null },
  isCrawled: { type: Boolean, default: false },
  /** Tin từ RSS: chỉ tóm tắt trong app; thẻ tin mở sourceUrl (bài gốc). */
  isExternalArticle: { type: Boolean, default: false },
  /** Từ RSS: thẻ &lt;category&gt;, dc:subject… — dùng filter trong app */
  rssCategories: { type: [String], default: [] },
  /** Tin crawl: id nguồn trong constants/newsSources (apod, esa, eso…) + logo/favicon. */
  sourceId: { type: String, default: null },
  sourceLogoUrl: { type: String, default: null },
  /** URL chuẩn hóa + khóa tiêu đề — chống trùng giữa các feed. */
  canonicalUrl: { type: String, default: null },
  dedupeKey: { type: String, default: null },
  /** Phút đọc bài gốc (ước lượng); null khi không đủ dữ liệu. */
  readingMinutes: { type: Number, default: null },
  /** APOD có thể là video; ảnh minh họa vẫn nằm ở imageUrl. */
  mediaType: { type: String, default: null },
  videoUrl: { type: String, default: null },
  imageCredit: { type: String, default: null },
  imageAlt: { type: String, default: null },
  /**
   * Lớp tiếng Việt tự động (LLM) — "Tóm tắt tự động". title/content gốc giữ nguyên.
   * viStatus: null (chưa xử lý) | 'done' | 'failed' (đã thử viAttempts lần, giữ tiếng Anh).
   */
  titleVi: { type: String, default: null },
  summaryVi: { type: String, default: null },
  viStatus: { type: String, default: null },
  viAttempts: { type: Number, default: 0 },
  viProvider: { type: String, default: null },
  viGeneratedAt: { type: Date, default: null },
  /** Chủ đề tin (khóa trong constants/newsTopics: planets, stars, galaxies…). */
  topics: { type: [String], default: [] },
  /** Hashtag thảo luận (#tag trong nội dung hoặc gửi kèm). */
  tags: { type: [String], default: [] },
  voteCount: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 },
  viewCount: { type: Number, default: 0 },
  isPinned: { type: Boolean, default: false },
  isHidden: { type: Boolean, default: false },
  hiddenAt: { type: Date, default: null },
  hiddenBy: { type: String, default: null },
  reportCount: { type: Number, default: 0 },
}, { timestamps: true });

postSchema.index({ forumId: 1, createdAt: -1 });
postSchema.index({ authorId: 1 });
postSchema.index({ isCrawled: 1, publishedAt: -1 });
postSchema.index({ sourceUrl: 1 }, { unique: true, sparse: true });
postSchema.index({ forumId: 1, rssCategories: 1 });
postSchema.index({ forumId: 1, topics: 1, publishedAt: -1 });
postSchema.index({ canonicalUrl: 1 }, { sparse: true });
postSchema.index({ dedupeKey: 1 }, { sparse: true });
postSchema.index({ isCrawled: 1, viStatus: 1, publishedAt: -1 });
postSchema.index({ forumId: 1, tags: 1 });
postSchema.index({ tags: 1, createdAt: -1 });
postSchema.index({ forumId: 1, courseSlug: 1, lessonSlug: 1 });
postSchema.index({ forumId: 1, learningLessonId: 1 });

module.exports = mongoose.model('Post', postSchema);
