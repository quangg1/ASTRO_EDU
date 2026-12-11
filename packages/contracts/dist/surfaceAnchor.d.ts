import { z } from 'zod';
/**
 * Điểm neo trên bề mặt (`anchor:<bodyId>/<anchorId>`) — một địa danh có toạ độ trên một thiên thể,
 * kèm ảnh thật, đoạn giải thích, câu kiểm tra. Explore bay camera tới đó và mở "cửa sổ quan sát".
 *
 * Toạ độ: vĩ độ planetocentric (−90..90), kinh độ ĐÔNG dương (−180..180) — quy ước IAU/USGS
 * cho Sao Hỏa, Mặt Trăng, Titan, Europa và quy ước địa lý cho Trái Đất.
 */
export declare const ANCHOR_KINDS: readonly ["landing-site", "volcano", "crater", "canyon", "basin", "mare", "mountain", "polar", "plain", "lake", "sea", "chaos", "storm", "plume", "ice", "impact", "observatory", "feature"];
export type AnchorKind = (typeof ANCHOR_KINDS)[number];
export declare const ANCHOR_KIND_VI: Record<AnchorKind, string>;
export declare const AnchorMediaSchema: z.ZodObject<{
    url: z.ZodString;
    /** Bản nhỏ cho danh sách (nếu có). */
    thumbUrl: z.ZodOptional<z.ZodString>;
    captionVi: z.ZodString;
    credit: z.ZodString;
    license: z.ZodEnum<["public-domain", "cc-by", "cc-by-sa", "other"]>;
    sourceUrl: z.ZodOptional<z.ZodString>;
    /** id trong thư viện ảnh NASA (images.nasa.gov) để tra lại. */
    nasaId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    url: string;
    captionVi: string;
    credit: string;
    license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
    thumbUrl?: string | undefined;
    sourceUrl?: string | undefined;
    nasaId?: string | undefined;
}, {
    url: string;
    captionVi: string;
    credit: string;
    license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
    thumbUrl?: string | undefined;
    sourceUrl?: string | undefined;
    nasaId?: string | undefined;
}>;
export type AnchorMedia = z.infer<typeof AnchorMediaSchema>;
export declare const SurfaceAnchorSchema: z.ZodObject<{
    id: z.ZodString;
    bodyId: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    kind: z.ZodEnum<["landing-site", "volcano", "crater", "canyon", "basin", "mare", "mountain", "polar", "plain", "lake", "sea", "chaos", "storm", "plume", "ice", "impact", "observatory", "feature"]>;
    titleVi: z.ZodString;
    titleEn: z.ZodString;
    /** Một dòng hiện trên nhãn marker. */
    blurbVi: z.ZodString;
    paragraphs: z.ZodArray<z.ZodString, "many">;
    /** Con số nổi bật: "Cao 22 km", "Hạ cánh 18/2/2021"… */
    stats: z.ZodDefault<z.ZodArray<z.ZodObject<{
        labelVi: z.ZodString;
        value: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        value: string;
        labelVi: string;
    }, {
        value: string;
        labelVi: string;
    }>, "many">>;
    conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** Mục bách khoa nên đọc tiếp. */
    article: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        depth: z.ZodEnum<["beginner", "explorer", "researcher"]>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        depth: "beginner" | "explorer" | "researcher";
    }, {
        id: string;
        depth: "beginner" | "explorer" | "researcher";
    }>>;
    /** Tàu/robot trong catalog 3D đã tới đây. */
    missionEntityIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    media: z.ZodDefault<z.ZodArray<z.ZodObject<{
        url: z.ZodString;
        /** Bản nhỏ cho danh sách (nếu có). */
        thumbUrl: z.ZodOptional<z.ZodString>;
        captionVi: z.ZodString;
        credit: z.ZodString;
        license: z.ZodEnum<["public-domain", "cc-by", "cc-by-sa", "other"]>;
        sourceUrl: z.ZodOptional<z.ZodString>;
        /** id trong thư viện ảnh NASA (images.nasa.gov) để tra lại. */
        nasaId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        captionVi: string;
        credit: string;
        license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
        thumbUrl?: string | undefined;
        sourceUrl?: string | undefined;
        nasaId?: string | undefined;
    }, {
        url: string;
        captionVi: string;
        credit: string;
        license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
        thumbUrl?: string | undefined;
        sourceUrl?: string | undefined;
        nasaId?: string | undefined;
    }>, "many">>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        question: z.ZodString;
        options: z.ZodArray<z.ZodString, "many">;
        answer: z.ZodNumber;
        explanation: z.ZodString;
        conceptId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        options: string[];
        id: string;
        question: string;
        answer: number;
        explanation: string;
        conceptId: string;
    }, {
        options: string[];
        id: string;
        question: string;
        answer: number;
        explanation: string;
        conceptId: string;
    }>, "many">;
    /** Camera dừng ở khoảng cách = bán kính × hệ số (nhỏ = sát hơn). */
    viewDistance: z.ZodDefault<z.ZodNumber>;
    order: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
    paragraphs: string[];
    conceptIds: string[];
    titleVi: string;
    titleEn: string;
    checks: {
        options: string[];
        id: string;
        question: string;
        answer: number;
        explanation: string;
        conceptId: string;
    }[];
    bodyId: string;
    lat: number;
    lng: number;
    blurbVi: string;
    stats: {
        value: string;
        labelVi: string;
    }[];
    missionEntityIds: string[];
    media: {
        url: string;
        captionVi: string;
        credit: string;
        license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
        thumbUrl?: string | undefined;
        sourceUrl?: string | undefined;
        nasaId?: string | undefined;
    }[];
    viewDistance: number;
    order: number;
    article?: {
        id: string;
        depth: "beginner" | "explorer" | "researcher";
    } | undefined;
}, {
    id: string;
    kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
    paragraphs: string[];
    titleVi: string;
    titleEn: string;
    checks: {
        options: string[];
        id: string;
        question: string;
        answer: number;
        explanation: string;
        conceptId: string;
    }[];
    bodyId: string;
    lat: number;
    lng: number;
    blurbVi: string;
    conceptIds?: string[] | undefined;
    article?: {
        id: string;
        depth: "beginner" | "explorer" | "researcher";
    } | undefined;
    stats?: {
        value: string;
        labelVi: string;
    }[] | undefined;
    missionEntityIds?: string[] | undefined;
    media?: {
        url: string;
        captionVi: string;
        credit: string;
        license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
        thumbUrl?: string | undefined;
        sourceUrl?: string | undefined;
        nasaId?: string | undefined;
    }[] | undefined;
    viewDistance?: number | undefined;
    order?: number | undefined;
}>;
export type SurfaceAnchor = z.infer<typeof SurfaceAnchorSchema>;
/** Gói điểm neo của một thiên thể (một file seed / một lần gọi API). */
export declare const BodyAnchorSetSchema: z.ZodObject<{
    bodyId: z.ZodString;
    /** Ghi chú về quy ước toạ độ / texture nếu khác thường. */
    noteVi: z.ZodOptional<z.ZodString>;
    anchors: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        bodyId: z.ZodString;
        lat: z.ZodNumber;
        lng: z.ZodNumber;
        kind: z.ZodEnum<["landing-site", "volcano", "crater", "canyon", "basin", "mare", "mountain", "polar", "plain", "lake", "sea", "chaos", "storm", "plume", "ice", "impact", "observatory", "feature"]>;
        titleVi: z.ZodString;
        titleEn: z.ZodString;
        /** Một dòng hiện trên nhãn marker. */
        blurbVi: z.ZodString;
        paragraphs: z.ZodArray<z.ZodString, "many">;
        /** Con số nổi bật: "Cao 22 km", "Hạ cánh 18/2/2021"… */
        stats: z.ZodDefault<z.ZodArray<z.ZodObject<{
            labelVi: z.ZodString;
            value: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            value: string;
            labelVi: string;
        }, {
            value: string;
            labelVi: string;
        }>, "many">>;
        conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** Mục bách khoa nên đọc tiếp. */
        article: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            depth: z.ZodEnum<["beginner", "explorer", "researcher"]>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        }, {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        }>>;
        /** Tàu/robot trong catalog 3D đã tới đây. */
        missionEntityIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        media: z.ZodDefault<z.ZodArray<z.ZodObject<{
            url: z.ZodString;
            /** Bản nhỏ cho danh sách (nếu có). */
            thumbUrl: z.ZodOptional<z.ZodString>;
            captionVi: z.ZodString;
            credit: z.ZodString;
            license: z.ZodEnum<["public-domain", "cc-by", "cc-by-sa", "other"]>;
            sourceUrl: z.ZodOptional<z.ZodString>;
            /** id trong thư viện ảnh NASA (images.nasa.gov) để tra lại. */
            nasaId: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }, {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }>, "many">>;
        checks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            options: z.ZodArray<z.ZodString, "many">;
            answer: z.ZodNumber;
            explanation: z.ZodString;
            conceptId: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }, {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }>, "many">;
        /** Camera dừng ở khoảng cách = bán kính × hệ số (nhỏ = sát hơn). */
        viewDistance: z.ZodDefault<z.ZodNumber>;
        order: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
        paragraphs: string[];
        conceptIds: string[];
        titleVi: string;
        titleEn: string;
        checks: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        bodyId: string;
        lat: number;
        lng: number;
        blurbVi: string;
        stats: {
            value: string;
            labelVi: string;
        }[];
        missionEntityIds: string[];
        media: {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }[];
        viewDistance: number;
        order: number;
        article?: {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        } | undefined;
    }, {
        id: string;
        kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
        paragraphs: string[];
        titleVi: string;
        titleEn: string;
        checks: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        bodyId: string;
        lat: number;
        lng: number;
        blurbVi: string;
        conceptIds?: string[] | undefined;
        article?: {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        } | undefined;
        stats?: {
            value: string;
            labelVi: string;
        }[] | undefined;
        missionEntityIds?: string[] | undefined;
        media?: {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }[] | undefined;
        viewDistance?: number | undefined;
        order?: number | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    bodyId: string;
    anchors: {
        id: string;
        kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
        paragraphs: string[];
        conceptIds: string[];
        titleVi: string;
        titleEn: string;
        checks: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        bodyId: string;
        lat: number;
        lng: number;
        blurbVi: string;
        stats: {
            value: string;
            labelVi: string;
        }[];
        missionEntityIds: string[];
        media: {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }[];
        viewDistance: number;
        order: number;
        article?: {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        } | undefined;
    }[];
    noteVi?: string | undefined;
}, {
    bodyId: string;
    anchors: {
        id: string;
        kind: "landing-site" | "volcano" | "crater" | "canyon" | "basin" | "mare" | "mountain" | "polar" | "plain" | "lake" | "sea" | "chaos" | "storm" | "plume" | "ice" | "impact" | "observatory" | "feature";
        paragraphs: string[];
        titleVi: string;
        titleEn: string;
        checks: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        bodyId: string;
        lat: number;
        lng: number;
        blurbVi: string;
        conceptIds?: string[] | undefined;
        article?: {
            id: string;
            depth: "beginner" | "explorer" | "researcher";
        } | undefined;
        stats?: {
            value: string;
            labelVi: string;
        }[] | undefined;
        missionEntityIds?: string[] | undefined;
        media?: {
            url: string;
            captionVi: string;
            credit: string;
            license: "public-domain" | "cc-by" | "cc-by-sa" | "other";
            thumbUrl?: string | undefined;
            sourceUrl?: string | undefined;
            nasaId?: string | undefined;
        }[] | undefined;
        viewDistance?: number | undefined;
        order?: number | undefined;
    }[];
    noteVi?: string | undefined;
}>;
export type BodyAnchorSet = z.infer<typeof BodyAnchorSetSchema>;
export type SurfaceAnchorSummary = Pick<SurfaceAnchor, 'id' | 'bodyId' | 'lat' | 'lng' | 'kind' | 'titleVi' | 'blurbVi' | 'order' | 'viewDistance'> & {
    thumbUrl?: string;
};
export declare function parseBodyAnchorSet(raw: unknown): BodyAnchorSet;
export declare function summarizeAnchor(a: SurfaceAnchor): SurfaceAnchorSummary;
export declare function anchorUnitId(bodyId: string, anchorId: string): string;
export declare function parseAnchorUnitId(raw: unknown): {
    bodyId: string;
    anchorId: string;
} | null;
export declare function anchorHref(bodyId: string, anchorId: string): string;
/** Khoảng cách góc lớn (độ) giữa hai toạ độ — để gợi ý "địa danh gần đây". */
export declare function angularDistanceDeg(a: {
    lat: number;
    lng: number;
}, b: {
    lat: number;
    lng: number;
}): number;
//# sourceMappingURL=surfaceAnchor.d.ts.map