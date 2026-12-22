import { describe, expect, it } from "vitest";
import {
    extractYouTubeVideoId,
    formatTimer,
    getDepthVideoIndex,
    getPreferredTab,
    getTopicVideos,
} from "../playlist-utils";

describe("playlist-utils", () => {
    describe("extractYouTubeVideoId", () => {
        it("extracts 11-char IDs from raw IDs, watch URLs, and short youtu.be URLs", () => {
            expect(extractYouTubeVideoId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
            expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s")).toBe(
                "dQw4w9WgXcQ"
            );
            expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
            expect(extractYouTubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(
                "dQw4w9WgXcQ"
            );
        });

        it("returns undefined for invalid IDs or non-video URLs", () => {
            expect(extractYouTubeVideoId("")).toBeUndefined();
            expect(extractYouTubeVideoId("https://www.youtube.com/results?search_query=os")).toBeUndefined();
            expect(extractYouTubeVideoId("too-short")).toBeUndefined();
        });
    });

    describe("getTopicVideos", () => {
        it("normalizes arrays, JSON strings, and deduplicates by videoId", () => {
            const videos = getTopicVideos({
                video_playlist_json: [
                    { videoId: "dQw4w9WgXcQ", title: "Lecture 1" },
                    { id: "dQw4w9WgXcQ", title: "Duplicate Lecture 1" },
                    { url: "https://youtu.be/9bZkp7q19f0", title: "Lecture 2" },
                ],
            });

            expect(videos).toHaveLength(2);
            expect(videos[0].videoId).toBe("dQw4w9WgXcQ");
            expect(videos[1].videoId).toBe("9bZkp7q19f0");
        });

        it("keeps YouTube search fallback stubs with empty videoId", () => {
            const videos = getTopicVideos({
                video_playlist_json: JSON.stringify([
                    {
                        videoId: "",
                        title: "Find videos: Paging",
                        url: "https://www.youtube.com/results?search_query=paging",
                    },
                ]),
            });

            expect(videos).toHaveLength(1);
            expect(videos[0].videoId).toBe("");
            expect(videos[0].url).toContain("youtube.com/results");
        });
    });

    describe("getPreferredTab", () => {
        it("prefers watch -> read -> practice in order", () => {
            expect(
                getPreferredTab({
                    video_playlist_json: [{ videoId: "dQw4w9WgXcQ" }],
                    notes: "# Notes",
                })
            ).toBe("watch");
            expect(getPreferredTab({ video_playlist_json: null, notes: "# Notes" })).toBe("read");
            expect(getPreferredTab({ video_playlist_json: null, notes: null })).toBe("practice");
        });
    });

    describe("getDepthVideoIndex & formatTimer", () => {
        it("selects appropriate video indices by depth", () => {
            expect(getDepthVideoIndex("short", 3)).toBe(0);
            expect(getDepthVideoIndex("medium", 3)).toBe(1);
            expect(getDepthVideoIndex("full", 3)).toBe(2);
            expect(getDepthVideoIndex("medium", 0)).toBe(-1);
        });

        it("formats seconds as MM:SS and clamps negatives to 00:00", () => {
            expect(formatTimer(600)).toBe("10:00");
            expect(formatTimer(65)).toBe("01:05");
            expect(formatTimer(-12)).toBe("00:00");
        });
    });
});
