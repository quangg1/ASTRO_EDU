/**
 * Public surface for the community domain (forums, posts, comments, news feed).
 *
 * Consumers (`app/community/**`, other features) import from here rather than
 * deep `./api/*` or `./ui/*` paths when a stable export exists.
 *
 * @see DOMAIN_MAP.md §3
 */
export {
  fetchForums,
  fetchForum,
  fetchForumPosts,
  fetchNews,
  fetchNewsCategories,
  fetchNewsTopics,
  fetchPopularTags,
  searchCommunityPosts,
  fetchPostsByTag,
  fetchPost,
  createPost,
  addComment,
  votePost,
  voteComment,
  markCommentHelpful,
  pinPost,
  deletePost,
} from './api/communityApi'
export type {
  Forum,
  Post,
  Comment,
  CommunityTagCount,
  CommunityGemReward,
  NewsTopicCount,
} from './api/communityApi'

export {
  isNewsForum,
  NEWS_FORUM_SLUG,
  composeForumUrl,
  DEFAULT_COURSE_QUESTION_FORUM,
} from './lib/forumKinds'

export {
  parseComposeContext,
  buildContextTitle,
  suggestPostTitle,
  composeContextToParams,
  learningContextBackHref,
  postLearningBackHref,
  createPostBodyFromContext,
} from './lib/composeContext'
export type { ComposeLearningContext, PathSource } from './lib/composeContext'

// Community-only helpers (HTML excerpt, thumbnails, engagement dedupe) — PR10
export {
  firstImageSrcFromHtml,
  stripFirstImgTag,
  isHtmlFragmentEmpty,
  looksLikeHtml,
  postThumbnailUrl,
  newsPostHref,
  newsPostOpensNewTab,
  plainTextExcerpt,
  apodExplanationFromContent,
} from './lib/postContent'
export {
  hasViSummary,
  newsTitle,
  newsSummary,
  newsDate,
  formatRelativeVi,
  formatDateVi,
  readingLabel,
  sourceLabel,
} from './lib/newsDisplay'
export { NEWS_TOPICS, newsTopicMeta, isNewsTopicKey } from './lib/newsTopics'
export type { NewsTopicKey, NewsTopicMeta } from './lib/newsTopics'
export {
  recordPostDetailView,
  recordPostSourceOpen,
} from './lib/postEngagement'

export { syncCommunityGemReward } from './lib/communityGemReward'

export {
  submitCommunityReport,
  fetchModerationQueue,
  resolveModerationReport,
  issueModerationWarning,
  setPostHidden,
  setCommentHidden,
  deleteCommentAsMod,
  REPORT_REASON_LABELS,
} from './api/moderationApi'
export type { ReportReason, ModerationQueueItem } from './api/moderationApi'

// UI lives in `./ui/*`. Only re-export leaves that do not import this barrel.
export { CommunityAskButton } from './ui/learning/CommunityAskButton'
export { LessonRelatedQuestions } from './ui/learning/LessonRelatedQuestions'
export { PostMarkdown } from './ui/PostMarkdown'
export { NewsHotRow } from './ui/NewsHotRow'
export { NewsCardLink } from './ui/NewsCardLink'
export { NewsCard } from './ui/news/NewsCard'
export { NewsHero } from './ui/news/NewsHero'
export { NewsTopicFilter } from './ui/news/NewsTopicFilter'
export { NewsArticle } from './ui/news/NewsArticle'
export { AiSummaryBadge, NewsSourceBadge, NewsTopicBadge, NewsImage } from './ui/news/NewsBits'
export { CommunitySearchBar } from './ui/shared/CommunitySearchBar'
export { PostSortBar } from './ui/shared/PostSortBar'
export { DiscussionPostList } from './ui/discussion/DiscussionPostList'
export { PostVoteRail } from './ui/discussion/PostVoteRail'
export { PostLearningContextChip } from './ui/learning/PostLearningContextChip'
export { NewsForumView } from './ui/news/NewsForumView'
export { DiscussionForumView } from './ui/discussion/DiscussionForumView'
export { TagChips } from './ui/shared/TagChips'
export { ReportContentButton } from './ui/moderation/ReportContentButton'
export { CommentThread } from './ui/comments/CommentThread'
export { ModerationQueuePanel } from './ui/moderation/ModerationQueuePanel'
