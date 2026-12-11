import { z } from 'zod';
import { type UrnKind } from './urn';
/**
 * Đồ thị tri thức: một bảng cạnh duy nhất nối bài học, khái niệm, thiên thể, sự kiện, thảo luận.
 * Hàm thuần — API, client (snapshot offline) và script dùng chung một luật.
 */
export declare const EDGE_TYPES: readonly ["about", "explains", "prerequisite", "partOf", "orbits", "visitedBy", "mentions", "illustrates", "relatedTo"];
export type EdgeType = (typeof EDGE_TYPES)[number];
/**
 * cms: người biên soạn gắn trong Studio · scene: bài học tự khai báo cảnh 3D ·
 * curated: dữ liệu seed đã duyệt trong repo · derived: suy ra từ cấu trúc (catalog, lộ trình) ·
 * ai-suggested: gợi ý máy, chỉ hiện khi reviewed=true.
 */
export declare const EDGE_SOURCES: readonly ["cms", "scene", "curated", "derived", "ai-suggested"];
export type EdgeSource = (typeof EDGE_SOURCES)[number];
export declare const KnowledgeEdgeSchema: z.ZodObject<{
    from: z.ZodEffects<z.ZodString, string, string>;
    to: z.ZodEffects<z.ZodString, string, string>;
    type: z.ZodEnum<["about", "explains", "prerequisite", "partOf", "orbits", "visitedBy", "mentions", "illustrates", "relatedTo"]>;
    source: z.ZodEnum<["cms", "scene", "curated", "derived", "ai-suggested"]>;
    weight: z.ZodDefault<z.ZodNumber>;
    reviewed: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    type: "about" | "explains" | "prerequisite" | "partOf" | "orbits" | "visitedBy" | "mentions" | "illustrates" | "relatedTo";
    from: string;
    to: string;
    source: "cms" | "scene" | "curated" | "derived" | "ai-suggested";
    weight: number;
    reviewed: boolean;
}, {
    type: "about" | "explains" | "prerequisite" | "partOf" | "orbits" | "visitedBy" | "mentions" | "illustrates" | "relatedTo";
    from: string;
    to: string;
    source: "cms" | "scene" | "curated" | "derived" | "ai-suggested";
    weight?: number | undefined;
    reviewed?: boolean | undefined;
}>;
export type KnowledgeEdge = z.infer<typeof KnowledgeEdgeSchema>;
export type GraphNode = {
    urn: string;
    kind: UrnKind;
    title: string;
    subtitle?: string;
    href?: string;
    /** Tên khác để tìm kiếm (không trả về client trong neighbors). */
    aliases?: string[];
};
export type GraphSnapshot = {
    version: 1;
    builtAt: string;
    nodes: GraphNode[];
    edges: KnowledgeEdge[];
};
export declare const GROUP_ORDER: UrnKind[];
export declare const GROUP_LABEL_VI: Record<UrnKind, string>;
type Adjacent = {
    edge: KnowledgeEdge;
    dir: 'out' | 'in';
};
export type KnowledgeGraphIndex = {
    nodes: Map<string, GraphNode>;
    adjacency: Map<string, Adjacent[]>;
    edgeCount: number;
    /** Cạnh bị bỏ vì một đầu không có node (dữ liệu trỏ sai). */
    dangling: KnowledgeEdge[];
};
/** Gộp node (node sau bổ sung trường còn thiếu) và cạnh (giữ nguồn mạnh nhất, trọng số lớn nhất). */
export declare function buildKnowledgeGraph(input: {
    nodes: GraphNode[];
    edges: KnowledgeEdge[];
}, opts?: {
    includeUnreviewed?: boolean;
}): KnowledgeGraphIndex;
export type NeighborItem = {
    urn: string;
    kind: UrnKind;
    title: string;
    subtitle?: string;
    href: string | null;
    type: EdgeType;
    direction: 'out' | 'in';
    relationVi: string;
    source: EdgeSource;
    score: number;
    /** true khi suy ra qua khái niệm chung (2 bước), không phải cạnh trực tiếp. */
    inferred?: boolean;
};
export type NeighborGroup = {
    kind: UrnKind;
    labelVi: string;
    total: number;
    items: NeighborItem[];
};
export type NeighborsResult = {
    node: {
        urn: string;
        kind: UrnKind;
        title: string;
        subtitle?: string;
        href: string | null;
    } | null;
    groups: NeighborGroup[];
};
export type NeighborsOptions = {
    kinds?: UrnKind[];
    types?: EdgeType[];
    limitPerGroup?: number;
    /** Bổ sung bài học dạy cùng khái niệm khi liên kết trực tiếp còn ít. Mặc định bật. */
    expandViaConcepts?: boolean;
};
export declare function getNeighbors(index: KnowledgeGraphIndex, rawUrn: string, opts?: NeighborsOptions): NeighborsResult;
/** Bỏ dấu tiếng Việt + chữ thường, để "sao tho" khớp "Sao Thổ". */
export declare function foldSearchText(s: string): string;
export type SearchHit = {
    urn: string;
    kind: UrnKind;
    title: string;
    subtitle?: string;
    href: string | null;
    score: number;
};
export declare function searchGraph(index: KnowledgeGraphIndex, query: string, opts?: {
    kinds?: UrnKind[];
    limit?: number;
}): SearchHit[];
export declare function graphStats(index: KnowledgeGraphIndex): {
    nodeCount: number;
    edgeCount: number;
    nodesByKind: Record<string, number>;
    edgesByType: Record<string, number>;
    isolatedCount: number;
    danglingCount: number;
};
/** Snapshot gọn để client dùng khi API không có (bỏ trường mặc định). */
export declare function toGraphSnapshot(index: KnowledgeGraphIndex, builtAt?: string): GraphSnapshot;
/**
 * Dạng nén cho file tĩnh (CDN): node là mảng, cạnh trỏ chỉ số node. Nhỏ hơn ~5 lần JSON thường.
 */
export type CompactGraphSnapshot = {
    v: 1;
    builtAt: string;
    types: readonly string[];
    sources: readonly string[];
    /** [urn, title, subtitle, href, aliases] */
    nodes: Array<[string, string, string | null, string | null, string[] | null]>;
    /** [fromIdx, toIdx, typeIdx, sourceIdx, weight×100] */
    edges: Array<[number, number, number, number, number]>;
};
export declare function encodeCompactSnapshot(snapshot: GraphSnapshot): CompactGraphSnapshot;
export declare function decodeCompactSnapshot(compact: CompactGraphSnapshot): GraphSnapshot;
export {};
//# sourceMappingURL=knowledgeGraph.d.ts.map