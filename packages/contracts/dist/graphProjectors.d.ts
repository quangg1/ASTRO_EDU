import type { GraphNode, KnowledgeEdge } from './knowledgeGraph';
/**
 * Projector: đọc nguồn dữ liệu hiện có (concept, lộ trình, catalog 3D, khóa học, lịch, thảo luận)
 * và sinh node + cạnh. Trường cũ giữ nguyên — đồ thị chỉ là chỉ mục hợp nhất.
 */
export type Projection = {
    nodes: GraphNode[];
    edges: KnowledgeEdge[];
};
export type ConceptInput = {
    id: string;
    title?: string;
    short_description?: string;
    aliases?: string[];
    prerequisites?: string[];
    related?: string[];
    published?: boolean;
};
export declare function projectConcepts(concepts: ConceptInput[]): Projection;
declare const DEPTHS: readonly ["beginner", "explorer", "researcher"];
type LessonLike = {
    id?: string;
    titleVi?: string;
    title?: string;
    conceptIds?: string[];
    conceptAnchors?: Array<{
        conceptId?: string;
    }>;
    sceneContext?: {
        primaryEntityId?: string;
        entityIds?: string[];
    } | null;
};
export type LearningModuleInput = {
    id?: string;
    titleVi?: string;
    title?: string;
    nodes?: Array<{
        id?: string;
        titleVi?: string;
        title?: string;
        depths?: Partial<Record<(typeof DEPTHS)[number], LessonLike[]>>;
    }>;
};
export declare function projectLearningPath(modules: LearningModuleInput[]): Projection;
export type CatalogEntityInput = {
    id: string;
    name?: string;
    nameVi?: string;
    group?: string;
    linkedPlanetName?: string;
    panelConfig?: {
        conceptTagIds?: string[];
        lessonIds?: string[];
    } | null;
};
/** Tên tiếng Việt cho các thiên thể quen thuộc; còn lại giữ tên quốc tế (Titan, Europa…). */
export declare const ENTITY_NAME_VI: Record<string, string>;
/**
 * Khái niệm mà loại thiên thể luôn minh hoạ (cạnh derived, trọng số thấp) — để thiên thể chưa được
 * Studio gắn concept vẫn có đường tới bài học dạy về loại của nó.
 */
export declare function defaultEntityConcepts(entityId: string): string[];
/**
 * @param hints entityId → concept id đã đối chiếu (đã lọc concept có thật). Chỉ dùng khi entity chưa gắn concept trong Studio.
 */
export declare function projectCatalog(entities: CatalogEntityInput[], opts?: {
    hints?: Record<string, string[]>;
}): Projection;
/**
 * Từ khóa gợi ý (showcaseEntityConceptHints.json) → concept có thật, khớp nguyên cụm với id / tên / alias.
 * Khớp chặt để không sinh liên kết sai; từ khóa không khớp bị bỏ qua.
 */
export declare function matchConceptHints(hintsByEntity: Record<string, string[]>, concepts: ConceptInput[]): Record<string, string[]>;
export type CourseLessonInput = {
    courseSlug: string;
    courseTitle?: string;
    lessonSlug: string;
    title?: string;
    conceptIds?: string[];
    sceneContext?: {
        primaryEntityId?: string;
        entityIds?: string[];
    } | null;
};
export declare function projectCourseLessons(rows: CourseLessonInput[]): Projection;
/** Loại sự kiện → khái niệm giải thích nó (id trong concepts.json). */
export declare const EVENT_TYPE_CONCEPTS: Record<string, string[]>;
export type CalendarEventInput = {
    eventId: string;
    titleVi?: string;
    type?: string;
    exploreView?: string | null;
    exploreTarget?: string | null;
    peakAt?: string | Date | null;
    startAt?: string | Date | null;
};
export declare function projectCalendarEvents(events: CalendarEventInput[]): Projection;
export type AnchorInput = {
    id: string;
    bodyId: string;
    titleVi?: string;
    blurbVi?: string;
    conceptIds?: string[];
    checks?: Array<{
        conceptId?: string;
    }>;
    missionEntityIds?: string[];
    article?: {
        id?: string;
    };
};
/** Điểm neo: partOf → thiên thể, explains → concept, visitedBy → tàu, relatedTo → bài bách khoa. */
export declare function projectAnchors(anchors: AnchorInput[]): Projection;
export type ArticleInput = {
    id: string;
    titleVi?: string;
    kickerVi?: string;
    sections?: Partial<Record<'beginner' | 'explorer' | 'researcher', Array<{
        conceptIds?: string[];
    }>>>;
    checks?: Partial<Record<'beginner' | 'explorer' | 'researcher', Array<{
        conceptId?: string;
    }>>>;
};
/** Bài bách khoa: about → thiên thể cùng id, explains → concept được dạy/kiểm tra trong bài. */
export declare function projectArticles(articles: ArticleInput[]): Projection;
export type PostInput = {
    id: string;
    title?: string;
    learningLessonId?: string | null;
    forumName?: string;
};
export declare function projectPosts(posts: PostInput[]): Projection;
export declare function projectStoredEdges(rows: Array<Partial<KnowledgeEdge>>): Projection;
export declare function mergeProjections(...parts: Projection[]): Projection;
export {};
//# sourceMappingURL=graphProjectors.d.ts.map