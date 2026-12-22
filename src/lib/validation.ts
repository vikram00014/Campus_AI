import { z } from "zod";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Matches generated verification IDs (e.g., CAI-AB12CD34) as well as
 * legacy fallback IDs (e.g., CAI-AB12CD34-EF5678).
 */
const VERIFICATION_ID_PATTERN = /^CAI-[A-Z0-9]{4,}(?:-[A-Z0-9]{4,})?$/;

export function isValidUuid(value: string): boolean {
    return UUID_PATTERN.test(value.trim());
}

export function normalizeVerificationId(raw: string): string {
    return raw.trim().toUpperCase();
}

export function isValidVerificationId(raw: string): boolean {
    return VERIFICATION_ID_PATTERN.test(normalizeVerificationId(raw));
}

/**
 * Validates that a redirect target is a safe relative in-app path.
 * Rejects protocol-relative URLs (//evil.com), external schemes (https://, javascript:),
 * backslashes, and control characters.
 */
export function isSafeRedirectPath(value: string | null | undefined): value is string {
    if (!value || typeof value !== "string") return false;
    const trimmed = value.trim();
    if (!trimmed.startsWith("/")) return false;
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return false;
    if (/[\r\n\0]/.test(trimmed)) return false;
    return true;
}

export function getSafeRedirectPath(
    value: string | null | undefined,
    fallback = "/dashboard"
): string {
    return isSafeRedirectPath(value) ? value.trim() : fallback;
}

/**
 * Validates that an external URL uses http: or https: and returns a normalized string.
 * Returns null for invalid URLs or dangerous schemes (javascript:, data:, vbscript:, etc.).
 */
export function sanitizeHttpUrl(raw: string | null | undefined): string | null {
    if (!raw || typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            return null;
        }
        return parsed.toString();
    } catch {
        return null;
    }
}

export function sanitizeDownloadFilename(name: string, fallback = "certificate"): string {
    const cleaned = name
        .replace(/[^a-z0-9]+/gi, "_")
        .replace(/^_+|_+$/g, "")
        .toLowerCase()
        .slice(0, 80);
    return cleaned || fallback;
}

export const parsedTopicSchema = z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).default(""),
    type: z.enum(["video", "notes", "task"]).catch("video"),
    estimatedMinutes: z.number().finite().min(5).max(240).catch(25),
});

export const parsedModuleSchema = z.object({
    title: z.string().trim().min(1).max(200),
    orderIndex: z.number().finite().optional(),
    topics: z.array(parsedTopicSchema).min(1),
});

export const courseSyllabusZodSchema = z.object({
    modules: z.array(parsedModuleSchema).min(1),
    totalEstimatedHours: z.number().finite().min(1).max(500).catch(10),
    prerequisites: z.array(z.string().trim().min(1)).catch([]),
});

export type ValidatedCourseSyllabus = {
    modules: Array<{
        title: string;
        orderIndex: number;
        topics: Array<{
            title: string;
            description: string;
            type: "video" | "notes" | "task";
            estimatedMinutes: number;
        }>;
    }>;
    totalEstimatedHours: number;
    prerequisites: string[];
};

/**
 * Validates LLM course syllabus output and guarantees sequential 1-based module
 * order indices so the first module is always unlocked even if the model returned
 * 0-based or duplicate orderIndex values.
 */
export function validateAndNormalizeCourseSyllabus(raw: unknown): ValidatedCourseSyllabus {
    const parsed = courseSyllabusZodSchema.parse(raw);

    const sortedModules = parsed.modules
        .map((mod, idx) => ({
            ...mod,
            _sortKey: typeof mod.orderIndex === "number" ? mod.orderIndex : idx + 1,
            _originalIndex: idx,
        }))
        .toSorted((a, b) => a._sortKey - b._sortKey || a._originalIndex - b._originalIndex)
        .map((mod, index) => ({
            title: mod.title,
            orderIndex: index + 1,
            topics: mod.topics.map((topic) => ({
                title: topic.title,
                description: topic.description,
                type: topic.type,
                estimatedMinutes: Math.round(topic.estimatedMinutes),
            })),
        }));

    return {
        modules: sortedModules,
        totalEstimatedHours: Math.round(parsed.totalEstimatedHours),
        prerequisites: parsed.prerequisites,
    };
}

export interface PracticeQuestionItem {
    question: string;
    options: string[];
    answer: string;
    explanation: string;
}

export function sanitizePracticeQuestions(questions: unknown): PracticeQuestionItem[] {
    if (!Array.isArray(questions)) return [];
    return questions.filter((item): item is PracticeQuestionItem => {
        if (!item || typeof item !== "object") return false;
        const candidate = item as Partial<PracticeQuestionItem>;
        return (
            typeof candidate.question === "string" &&
            candidate.question.trim().length > 0 &&
            typeof candidate.answer === "string" &&
            typeof candidate.explanation === "string" &&
            Array.isArray(candidate.options) &&
            candidate.options.length >= 2 &&
            candidate.options.every((option) => typeof option === "string" && option.trim().length > 0) &&
            candidate.options.includes(candidate.answer)
        );
    });
}
