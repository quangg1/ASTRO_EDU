import { z } from 'zod';
/**
 * Bài bách khoa (`article:<entityId>`) — docs/plans/solar-encyclopedia-and-knowledge-graph.md §B.2.
 * Infobox và mục "so với Trái Đất" tự sinh từ `facts`, không viết tay.
 */
export declare const ENCYCLOPEDIA_DEPTHS: readonly ["beginner", "explorer", "researcher"];
export type EncyclopediaDepth = (typeof ENCYCLOPEDIA_DEPTHS)[number];
export declare const ENCYCLOPEDIA_DEPTH_VI: Record<EncyclopediaDepth, string>;
/** Số liệu chuẩn (NASA NSSDC Planetary / Sun Fact Sheet, hệ mét). */
export declare const BodyFactsSchema: z.ZodObject<{
    kind: z.ZodEnum<["star", "terrestrial", "gas-giant", "ice-giant"]>;
    diameterKm: z.ZodNumber;
    /** 10^24 kg */
    massE24Kg: z.ZodNumber;
    densityKgM3: z.ZodNumber;
    gravityMS2: z.ZodNumber;
    escapeKmS: z.ZodNumber;
    /** Chu kỳ tự quay so với sao (giờ); âm = quay nghịch. */
    rotationHours: z.ZodNumber;
    /** Một ngày Mặt Trời (giờ) — null với Mặt Trời. */
    dayHours: z.ZodNullable<z.ZodNumber>;
    /** Bán trục lớn (triệu km) — null với Mặt Trời. */
    distanceMkm: z.ZodNullable<z.ZodNumber>;
    perihelionMkm: z.ZodNullable<z.ZodNumber>;
    aphelionMkm: z.ZodNullable<z.ZodNumber>;
    orbitalPeriodDays: z.ZodNullable<z.ZodNumber>;
    orbitalVelocityKmS: z.ZodNullable<z.ZodNumber>;
    inclinationDeg: z.ZodNullable<z.ZodNumber>;
    eccentricity: z.ZodNullable<z.ZodNumber>;
    /** Độ nghiêng trục so với mặt phẳng quỹ đạo. */
    obliquityDeg: z.ZodNumber;
    meanTempC: z.ZodNumber;
    /** null = không có bề mặt rắn. */
    surfacePressureBar: z.ZodNullable<z.ZodNumber>;
    moons: z.ZodObject<{
        count: z.ZodNumber;
        atLeast: z.ZodDefault<z.ZodBoolean>;
        asOf: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        count: number;
        atLeast: boolean;
        asOf: number;
    }, {
        count: number;
        asOf: number;
        atLeast?: boolean | undefined;
    }>;
    rings: z.ZodBoolean;
    globalMagneticField: z.ZodBoolean;
    atmosphereVi: z.ZodString;
}, "strip", z.ZodTypeAny, {
    kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
    diameterKm: number;
    massE24Kg: number;
    densityKgM3: number;
    gravityMS2: number;
    escapeKmS: number;
    rotationHours: number;
    dayHours: number | null;
    distanceMkm: number | null;
    perihelionMkm: number | null;
    aphelionMkm: number | null;
    orbitalPeriodDays: number | null;
    orbitalVelocityKmS: number | null;
    inclinationDeg: number | null;
    eccentricity: number | null;
    obliquityDeg: number;
    meanTempC: number;
    surfacePressureBar: number | null;
    moons: {
        count: number;
        atLeast: boolean;
        asOf: number;
    };
    rings: boolean;
    globalMagneticField: boolean;
    atmosphereVi: string;
}, {
    kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
    diameterKm: number;
    massE24Kg: number;
    densityKgM3: number;
    gravityMS2: number;
    escapeKmS: number;
    rotationHours: number;
    dayHours: number | null;
    distanceMkm: number | null;
    perihelionMkm: number | null;
    aphelionMkm: number | null;
    orbitalPeriodDays: number | null;
    orbitalVelocityKmS: number | null;
    inclinationDeg: number | null;
    eccentricity: number | null;
    obliquityDeg: number;
    meanTempC: number;
    surfacePressureBar: number | null;
    moons: {
        count: number;
        asOf: number;
        atLeast?: boolean | undefined;
    };
    rings: boolean;
    globalMagneticField: boolean;
    atmosphereVi: string;
}>;
export type BodyFacts = z.infer<typeof BodyFactsSchema>;
export declare const ArticleSectionSchema: z.ZodObject<{
    heading: z.ZodString;
    paragraphs: z.ZodArray<z.ZodString, "many">;
    /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
    conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    heading: string;
    paragraphs: string[];
    conceptIds: string[];
}, {
    heading: string;
    paragraphs: string[];
    conceptIds?: string[] | undefined;
}>;
export type ArticleSection = z.infer<typeof ArticleSectionSchema>;
export declare const ArticleCheckSchema: z.ZodObject<{
    id: z.ZodString;
    question: z.ZodString;
    options: z.ZodArray<z.ZodString, "many">;
    answer: z.ZodNumber;
    explanation: z.ZodString;
    /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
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
}>;
export type ArticleCheck = z.infer<typeof ArticleCheckSchema>;
export declare const ArticleTimelineItemSchema: z.ZodObject<{
    year: z.ZodNumber;
    /** Năm kết thúc (khoảng thời gian, vd. sứ mệnh 2004–2017). */
    untilYear: z.ZodOptional<z.ZodNumber>;
    kind: z.ZodEnum<["discovery", "mission", "observation", "theory"]>;
    textVi: z.ZodString;
    /** Tàu vũ trụ trong catalog 3D (nếu có) → link sang Explore. */
    entityId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kind: "discovery" | "mission" | "observation" | "theory";
    year: number;
    textVi: string;
    untilYear?: number | undefined;
    entityId?: string | undefined;
}, {
    kind: "discovery" | "mission" | "observation" | "theory";
    year: number;
    textVi: string;
    untilYear?: number | undefined;
    entityId?: string | undefined;
}>;
export type ArticleTimelineItem = z.infer<typeof ArticleTimelineItemSchema>;
export declare const EncyclopediaArticleSchema: z.ZodObject<{
    id: z.ZodString;
    titleVi: z.ZodString;
    titleEn: z.ZodString;
    kickerVi: z.ZodString;
    leadVi: z.ZodString;
    facts: z.ZodObject<{
        kind: z.ZodEnum<["star", "terrestrial", "gas-giant", "ice-giant"]>;
        diameterKm: z.ZodNumber;
        /** 10^24 kg */
        massE24Kg: z.ZodNumber;
        densityKgM3: z.ZodNumber;
        gravityMS2: z.ZodNumber;
        escapeKmS: z.ZodNumber;
        /** Chu kỳ tự quay so với sao (giờ); âm = quay nghịch. */
        rotationHours: z.ZodNumber;
        /** Một ngày Mặt Trời (giờ) — null với Mặt Trời. */
        dayHours: z.ZodNullable<z.ZodNumber>;
        /** Bán trục lớn (triệu km) — null với Mặt Trời. */
        distanceMkm: z.ZodNullable<z.ZodNumber>;
        perihelionMkm: z.ZodNullable<z.ZodNumber>;
        aphelionMkm: z.ZodNullable<z.ZodNumber>;
        orbitalPeriodDays: z.ZodNullable<z.ZodNumber>;
        orbitalVelocityKmS: z.ZodNullable<z.ZodNumber>;
        inclinationDeg: z.ZodNullable<z.ZodNumber>;
        eccentricity: z.ZodNullable<z.ZodNumber>;
        /** Độ nghiêng trục so với mặt phẳng quỹ đạo. */
        obliquityDeg: z.ZodNumber;
        meanTempC: z.ZodNumber;
        /** null = không có bề mặt rắn. */
        surfacePressureBar: z.ZodNullable<z.ZodNumber>;
        moons: z.ZodObject<{
            count: z.ZodNumber;
            atLeast: z.ZodDefault<z.ZodBoolean>;
            asOf: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            count: number;
            atLeast: boolean;
            asOf: number;
        }, {
            count: number;
            asOf: number;
            atLeast?: boolean | undefined;
        }>;
        rings: z.ZodBoolean;
        globalMagneticField: z.ZodBoolean;
        atmosphereVi: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
        diameterKm: number;
        massE24Kg: number;
        densityKgM3: number;
        gravityMS2: number;
        escapeKmS: number;
        rotationHours: number;
        dayHours: number | null;
        distanceMkm: number | null;
        perihelionMkm: number | null;
        aphelionMkm: number | null;
        orbitalPeriodDays: number | null;
        orbitalVelocityKmS: number | null;
        inclinationDeg: number | null;
        eccentricity: number | null;
        obliquityDeg: number;
        meanTempC: number;
        surfacePressureBar: number | null;
        moons: {
            count: number;
            atLeast: boolean;
            asOf: number;
        };
        rings: boolean;
        globalMagneticField: boolean;
        atmosphereVi: string;
    }, {
        kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
        diameterKm: number;
        massE24Kg: number;
        densityKgM3: number;
        gravityMS2: number;
        escapeKmS: number;
        rotationHours: number;
        dayHours: number | null;
        distanceMkm: number | null;
        perihelionMkm: number | null;
        aphelionMkm: number | null;
        orbitalPeriodDays: number | null;
        orbitalVelocityKmS: number | null;
        inclinationDeg: number | null;
        eccentricity: number | null;
        obliquityDeg: number;
        meanTempC: number;
        surfacePressureBar: number | null;
        moons: {
            count: number;
            asOf: number;
            atLeast?: boolean | undefined;
        };
        rings: boolean;
        globalMagneticField: boolean;
        atmosphereVi: string;
    }>;
    sections: z.ZodObject<{
        beginner: z.ZodArray<z.ZodObject<{
            heading: z.ZodString;
            paragraphs: z.ZodArray<z.ZodString, "many">;
            /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
            conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }, {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }>, "many">;
        explorer: z.ZodArray<z.ZodObject<{
            heading: z.ZodString;
            paragraphs: z.ZodArray<z.ZodString, "many">;
            /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
            conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }, {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }>, "many">;
        researcher: z.ZodArray<z.ZodObject<{
            heading: z.ZodString;
            paragraphs: z.ZodArray<z.ZodString, "many">;
            /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
            conceptIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }, {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        beginner: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
        explorer: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
        researcher: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
    }, {
        beginner: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
        explorer: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
        researcher: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
    }>;
    checks: z.ZodObject<{
        beginner: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            options: z.ZodArray<z.ZodString, "many">;
            answer: z.ZodNumber;
            explanation: z.ZodString;
            /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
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
        explorer: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            options: z.ZodArray<z.ZodString, "many">;
            answer: z.ZodNumber;
            explanation: z.ZodString;
            /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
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
        researcher: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            options: z.ZodArray<z.ZodString, "many">;
            answer: z.ZodNumber;
            explanation: z.ZodString;
            /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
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
    }, "strip", z.ZodTypeAny, {
        beginner: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        explorer: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        researcher: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
    }, {
        beginner: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        explorer: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        researcher: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
    }>;
    timeline: z.ZodArray<z.ZodObject<{
        year: z.ZodNumber;
        /** Năm kết thúc (khoảng thời gian, vd. sứ mệnh 2004–2017). */
        untilYear: z.ZodOptional<z.ZodNumber>;
        kind: z.ZodEnum<["discovery", "mission", "observation", "theory"]>;
        textVi: z.ZodString;
        /** Tàu vũ trụ trong catalog 3D (nếu có) → link sang Explore. */
        entityId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        kind: "discovery" | "mission" | "observation" | "theory";
        year: number;
        textVi: string;
        untilYear?: number | undefined;
        entityId?: string | undefined;
    }, {
        kind: "discovery" | "mission" | "observation" | "theory";
        year: number;
        textVi: string;
        untilYear?: number | undefined;
        entityId?: string | undefined;
    }>, "many">;
    sources: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        url: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        label: string;
        url: string;
    }, {
        label: string;
        url: string;
    }>, "many">;
    updatedAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    titleVi: string;
    titleEn: string;
    kickerVi: string;
    leadVi: string;
    facts: {
        kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
        diameterKm: number;
        massE24Kg: number;
        densityKgM3: number;
        gravityMS2: number;
        escapeKmS: number;
        rotationHours: number;
        dayHours: number | null;
        distanceMkm: number | null;
        perihelionMkm: number | null;
        aphelionMkm: number | null;
        orbitalPeriodDays: number | null;
        orbitalVelocityKmS: number | null;
        inclinationDeg: number | null;
        eccentricity: number | null;
        obliquityDeg: number;
        meanTempC: number;
        surfacePressureBar: number | null;
        moons: {
            count: number;
            atLeast: boolean;
            asOf: number;
        };
        rings: boolean;
        globalMagneticField: boolean;
        atmosphereVi: string;
    };
    sections: {
        beginner: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
        explorer: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
        researcher: {
            heading: string;
            paragraphs: string[];
            conceptIds: string[];
        }[];
    };
    checks: {
        beginner: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        explorer: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        researcher: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
    };
    timeline: {
        kind: "discovery" | "mission" | "observation" | "theory";
        year: number;
        textVi: string;
        untilYear?: number | undefined;
        entityId?: string | undefined;
    }[];
    sources: {
        label: string;
        url: string;
    }[];
    updatedAt: string;
}, {
    id: string;
    titleVi: string;
    titleEn: string;
    kickerVi: string;
    leadVi: string;
    facts: {
        kind: "star" | "terrestrial" | "gas-giant" | "ice-giant";
        diameterKm: number;
        massE24Kg: number;
        densityKgM3: number;
        gravityMS2: number;
        escapeKmS: number;
        rotationHours: number;
        dayHours: number | null;
        distanceMkm: number | null;
        perihelionMkm: number | null;
        aphelionMkm: number | null;
        orbitalPeriodDays: number | null;
        orbitalVelocityKmS: number | null;
        inclinationDeg: number | null;
        eccentricity: number | null;
        obliquityDeg: number;
        meanTempC: number;
        surfacePressureBar: number | null;
        moons: {
            count: number;
            asOf: number;
            atLeast?: boolean | undefined;
        };
        rings: boolean;
        globalMagneticField: boolean;
        atmosphereVi: string;
    };
    sections: {
        beginner: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
        explorer: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
        researcher: {
            heading: string;
            paragraphs: string[];
            conceptIds?: string[] | undefined;
        }[];
    };
    checks: {
        beginner: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        explorer: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
        researcher: {
            options: string[];
            id: string;
            question: string;
            answer: number;
            explanation: string;
            conceptId: string;
        }[];
    };
    timeline: {
        kind: "discovery" | "mission" | "observation" | "theory";
        year: number;
        textVi: string;
        untilYear?: number | undefined;
        entityId?: string | undefined;
    }[];
    sources: {
        label: string;
        url: string;
    }[];
    updatedAt: string;
}>;
export type EncyclopediaArticle = z.infer<typeof EncyclopediaArticleSchema>;
export type EncyclopediaArticleSummary = Pick<EncyclopediaArticle, 'id' | 'titleVi' | 'titleEn' | 'kickerVi' | 'leadVi' | 'facts'>;
export declare function parseEncyclopediaArticle(raw: unknown): EncyclopediaArticle;
/** Mỗi depth của một bài là một "đơn vị học" — dùng làm lessonId trong learning-state. */
export declare function encyclopediaUnitId(articleId: string, depth: EncyclopediaDepth): string;
export declare function parseEncyclopediaUnitId(raw: unknown): {
    articleId: string;
    depth: EncyclopediaDepth;
} | null;
export declare function encyclopediaHref(articleId: string, depth?: EncyclopediaDepth): string;
/** Đạt checkpoint: đúng ≥ 2/3 (làm tròn lên). */
export declare function checkpointPassed(correct: number, total: number): boolean;
export type InfoboxRow = {
    key: string;
    labelVi: string;
    value: string;
    compareVi?: string | null;
};
/** Bảng dữ kiện + "so với Trái Đất" từ số liệu thô. `earth` = facts của Trái Đất. */
export declare function buildInfobox(f: BodyFacts, earth: BodyFacts, isEarth?: boolean): InfoboxRow[];
/** Một hàng của bảng so sánh: giá trị từng vật thể + vật lớn nhất (để tô đậm). */
export type CompareRow = {
    key: string;
    labelVi: string;
    values: string[];
    maxIndex: number | null;
};
export declare function buildCompareRows(facts: BodyFacts[]): CompareRow[];
//# sourceMappingURL=encyclopedia.d.ts.map