const { isNewsForum } = require('../constants/forumCatalog');
const { sanitizeDiscussionHtml, sanitizeLessonHtml } = require('../../../shared/sanitizeRichHtml');

/**
 * Làm sạch lại thân bài khi trả về — dữ liệu cũ lưu trước khi có allowlist cũng an toàn.
 * Tin crawl (đã escape khi tạo) dùng allowlist rộng để giữ class định dạng như `news-credit`.
 */
function sanitizePostBody(post) {
  if (!post || typeof post.content !== 'string') return post;
  const content = post.isCrawled
    ? sanitizeLessonHtml(post.content)
    : sanitizeDiscussionHtml(post.content, Number.MAX_SAFE_INTEGER);
  return { ...post, content };
}

function sanitizeCommentBody(comment) {
  if (!comment || typeof comment.content !== 'string') return comment;
  return { ...comment, content: sanitizeDiscussionHtml(comment.content, Number.MAX_SAFE_INTEGER) };
}

function forumDetail(forum) {
  return { ...forum, isNews: isNewsForum(forum) };
}

/** Gắn lá phiếu của chính người xem vào từng bài — null nếu chưa vote. */
function withMyVotes(rows, voteMap) {
  if (!voteMap) return rows;
  return rows.map((row) => ({ ...row, myVote: voteMap[String(row._id)] ?? null }));
}

/**
 * Danh sách trải rộng nhiều forum cần kèm nhãn forum để client khỏi gọi thêm.
 */
function withForumMeta(posts, forums) {
  const forumById = new Map(forums.map((forum) => [String(forum._id), forum]));
  return posts.map((post) => {
    const forum = forumById.get(String(post.forumId));
    return {
      ...post,
      forumSlug: forum?.slug || null,
      forumTitle: forum?.title || null,
      forumIsNews: forum ? isNewsForum(forum) : false,
    };
  });
}

module.exports = { forumDetail, withMyVotes, withForumMeta, sanitizePostBody, sanitizeCommentBody };
