import { z } from 'zod';
/**
 * Một định danh chung cho mọi thứ học được / khám phá được (docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.1).
 *
 *   entity:planet-saturn            concept:orbital_resonance
 *   lesson:lp:<lessonId>            lesson:course:<courseSlug>/<lessonSlug>
 *   path:<moduleId>                 path:<moduleId>/<nodeId>
 *   event:<eventId>                 post:<postId>
 *   small-body:<number|name>        constellation:<id>       stage:<id>
 *   article:<entityId>              (bài bách khoa của một thiên thể)
 *   anchor:<bodyId>/<anchorId>      (điểm neo trên bề mặt, vd. anchor:planet-mars/jezero)
 */
export declare const URN_KINDS: readonly ["entity", "article", "anchor", "concept", "lesson", "path", "event", "post", "small-body", "constellation", "stage"];
export type UrnKind = (typeof URN_KINDS)[number];
export type ParsedUrn = {
    kind: UrnKind;
    id: string;
    urn: string;
};
export declare function isUrnKind(value: unknown): value is UrnKind;
export declare function parseUrn(raw: unknown): ParsedUrn | null;
export declare function formatUrn(kind: UrnKind, id: string): string;
export declare const UrnSchema: z.ZodEffects<z.ZodString, string, string>;
/** Các dạng hay dùng — tránh tự ghép chuỗi ở nhiều nơi. */
export declare const urn: {
    entity: (id: string) => string;
    article: (id: string) => string;
    anchor: (bodyId: string, anchorId: string) => string;
    concept: (id: string) => string;
    lpLesson: (lessonId: string) => string;
    courseLesson: (courseSlug: string, lessonSlug: string) => string;
    pathModule: (moduleId: string) => string;
    pathNode: (moduleId: string, nodeId: string) => string;
    event: (eventId: string) => string;
    post: (postId: string) => string;
    smallBody: (key: string | number) => string;
};
/**
 * Đường dẫn mặc định khi node không mang sẵn `href` (bài LP cần module/node nên luôn mang sẵn).
 */
export declare function defaultUrnHref(raw: string): string | null;
//# sourceMappingURL=urn.d.ts.map