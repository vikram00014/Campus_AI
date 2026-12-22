import type { CourseTopic } from "@/app/actions/player";

export interface PlaylistVideo {
    videoId: string;
    title?: string;
    url?: string;
}

export type TopicTab = "watch" | "read" | "practice";
export type VideoDepth = "short" | "medium" | "full";
export type PracticeDifficulty = "easy" | "medium" | "hard";

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

function parseJsonSafe(value: string): unknown {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}

function asRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object") {
        return null;
    }
    return value as Record<string, unknown>;
}

function asString(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
}

export function extractYouTubeVideoId(raw?: string): string | undefined {
    if (!raw) {
        return undefined;
    }

    const cleaned = raw.trim();
    if (YOUTUBE_ID_PATTERN.test(cleaned)) {
        return cleaned;
    }

    try {
        const url = new URL(cleaned);
        const v = url.searchParams.get("v");
        if (v && YOUTUBE_ID_PATTERN.test(v)) {
            return v;
        }

        const pathParts = url.pathname.split("/").filter(Boolean);
        const lastPart = pathParts[pathParts.length - 1];
        if (lastPart && YOUTUBE_ID_PATTERN.test(lastPart)) {
            return lastPart;
        }
    } catch {
        return undefined;
    }

    return undefined;
}

function normalizeRawPlaylist(topic?: Pick<CourseTopic, "video_playlist_json">): unknown[] {
    if (!topic) {
        return [];
    }

    const raw = topic.video_playlist_json;
    if (Array.isArray(raw)) {
        return raw;
    }

    if (typeof raw === "string") {
        const parsed = parseJsonSafe(raw);
        if (Array.isArray(parsed)) {
            return parsed;
        }
        if (parsed) {
            return [parsed];
        }
        return [];
    }

    if (raw && typeof raw === "object") {
        return [raw];
    }

    return [];
}

function normalizePlaylistItem(item: unknown): PlaylistVideo | null {
    const record = asRecord(item);
    if (!record) {
        return null;
    }

    const rawVideoId =
        asString(record.videoId) ||
        asString(record.id) ||
        extractYouTubeVideoId(asString(record.url));
    const videoId = extractYouTubeVideoId(rawVideoId);
    const url = asString(record.url);
    const title = asString(record.title);

    if (!videoId) {
        if (url && (url.includes("youtube.com") || url.includes("youtu.be"))) {
            return {
                videoId: "",
                title: title || "Find lectures on YouTube",
                url,
            };
        }
        return null;
    }

    return {
        videoId,
        title,
        url: url || `https://www.youtube.com/watch?v=${videoId}`,
    };
}

export function getTopicVideos(
    topic?: Pick<CourseTopic, "video_playlist_json">
): PlaylistVideo[] {
    const normalized = normalizeRawPlaylist(topic)
        .map(normalizePlaylistItem)
        .filter((item): item is PlaylistVideo => item !== null);

    const deduped = new Map<string, PlaylistVideo>();
    normalized.forEach((video) => {
        const key = video.videoId || video.url || "video";
        if (!deduped.has(key)) {
            deduped.set(key, video);
        }
    });

    return Array.from(deduped.values());
}

export function getPreferredTab(
    topic?: Pick<CourseTopic, "video_playlist_json" | "notes">
): TopicTab {
    const hasVideos = getTopicVideos(topic).length > 0;
    if (hasVideos) {
        return "watch";
    }
    if (topic?.notes) {
        return "read";
    }
    return "practice";
}

export function getDepthVideoIndex(depth: VideoDepth, count: number): number {
    if (count <= 0) {
        return -1;
    }
    if (depth === "short") {
        return 0;
    }
    if (depth === "medium") {
        return Math.min(1, count - 1);
    }
    return count - 1;
}

export function formatTimer(totalSeconds: number): string {
    const clamped = Math.max(0, totalSeconds);
    const minutes = Math.floor(clamped / 60)
        .toString()
        .padStart(2, "0");
    const seconds = (clamped % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
}
