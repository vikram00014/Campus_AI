import { describe, expect, it } from "vitest";
import {
    getSafeRedirectPath,
    isSafeRedirectPath,
    isValidUuid,
    isValidVerificationId,
    normalizeVerificationId,
    sanitizeDownloadFilename,
    sanitizeHttpUrl,
    sanitizePracticeQuestions,
    validateAndNormalizeCourseSyllabus,
} from "../validation";

describe("validation utilities", () => {
    describe("isValidUuid", () => {
        it("accepts standard v4 UUIDs", () => {
            expect(isValidUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
        });

        it("rejects non-UUID strings", () => {
            expect(isValidUuid("not-a-uuid")).toBe(false);
            expect(isValidUuid("")).toBe(false);
            expect(isValidUuid("../../../etc/passwd")).toBe(false);
        });
    });

    describe("isValidVerificationId", () => {
        it("accepts canonical and fallback CAI verification IDs", () => {
            expect(isValidVerificationId("CAI-AB12CD34")).toBe(true);
            expect(isValidVerificationId("  cai-ab12cd34  ")).toBe(true);
            expect(isValidVerificationId("CAI-550E8400-123456")).toBe(true);
        });

        it("rejects malformed IDs", () => {
            expect(isValidVerificationId("ABC")).toBe(false);
            expect(isValidVerificationId("CAI-12")).toBe(false);
            expect(isValidVerificationId("CAI-1234/../../etc")).toBe(false);
        });

        it("normalizes verification IDs to trimmed uppercase", () => {
            expect(normalizeVerificationId("  cai-a1b2c3d4 ")).toBe("CAI-A1B2C3D4");
        });
    });

    describe("isSafeRedirectPath / getSafeRedirectPath", () => {
        it("allows safe in-app relative routes", () => {
            expect(isSafeRedirectPath("/dashboard")).toBe(true);
            expect(isSafeRedirectPath("/courses/create?step=1")).toBe(true);
            expect(getSafeRedirectPath("/profile")).toBe("/profile");
        });

        it("blocks open redirect attempts and dangerous schemes", () => {
            expect(isSafeRedirectPath("https://evil.com")).toBe(false);
            expect(isSafeRedirectPath("//evil.com/phish")).toBe(false);
            expect(isSafeRedirectPath("/\\evil.com")).toBe(false);
            expect(isSafeRedirectPath("javascript:alert(1)")).toBe(false);
            expect(isSafeRedirectPath("/dashboard\r\nSet-Cookie: a=b")).toBe(false);
            expect(getSafeRedirectPath("//evil.com", "/dashboard")).toBe("/dashboard");
            expect(getSafeRedirectPath(undefined, "/dashboard")).toBe("/dashboard");
        });
    });

    describe("sanitizeHttpUrl", () => {
        it("permits valid http/https URLs", () => {
            expect(sanitizeHttpUrl("https://linkedin.com/in/student")).toBe(
                "https://linkedin.com/in/student"
            );
            expect(sanitizeHttpUrl("http://example.edu/profile")).toBe(
                "http://example.edu/profile"
            );
        });

        it("rejects javascript:, data:, and malformed URLs", () => {
            expect(sanitizeHttpUrl("javascript:alert(1)")).toBeNull();
            expect(sanitizeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
            expect(sanitizeHttpUrl("not a url")).toBeNull();
            expect(sanitizeHttpUrl("")).toBeNull();
        });
    });

    describe("sanitizeDownloadFilename", () => {
        it("strips unsafe characters and normalizes to lowercase", () => {
            expect(sanitizeDownloadFilename("Operating Systems (CS-301)!")).toBe(
                "operating_systems_cs_301"
            );
            expect(sanitizeDownloadFilename("///", "course")).toBe("course");
        });
    });

    describe("validateAndNormalizeCourseSyllabus", () => {
        it("normalizes 0-based or out-of-order module orderIndex to sequential 1-based", () => {
            const result = validateAndNormalizeCourseSyllabus({
                modules: [
                    {
                        title: "Memory Management",
                        orderIndex: 2,
                        topics: [
                            {
                                title: "Paging",
                                description: "Page tables",
                                type: "video",
                                estimatedMinutes: 30,
                            },
                        ],
                    },
                    {
                        title: "Processes",
                        orderIndex: 0,
                        topics: [
                            {
                                title: "CPU Scheduling",
                                description: "Round robin",
                                type: "notes",
                                estimatedMinutes: 25.4,
                            },
                        ],
                    },
                ],
                totalEstimatedHours: 12.6,
                prerequisites: ["C Programming"],
            });

            expect(result.modules[0].title).toBe("Processes");
            expect(result.modules[0].orderIndex).toBe(1);
            expect(result.modules[0].topics[0].estimatedMinutes).toBe(25);
            expect(result.modules[1].title).toBe("Memory Management");
            expect(result.modules[1].orderIndex).toBe(2);
            expect(result.totalEstimatedHours).toBe(13);
        });

        it("rejects empty module lists", () => {
            expect(() =>
                validateAndNormalizeCourseSyllabus({
                    modules: [],
                    totalEstimatedHours: 5,
                    prerequisites: [],
                })
            ).toThrow();
        });
    });

    describe("sanitizePracticeQuestions", () => {
        it("keeps only well-formed questions whose answer exists in options", () => {
            const result = sanitizePracticeQuestions([
                {
                    question: "What is a mutex?",
                    options: ["A lock", "A thread", "A file", "A socket"],
                    answer: "A lock",
                    explanation: "Mutexes provide mutual exclusion.",
                },
                {
                    question: "Broken question with mismatched answer",
                    options: ["A", "B", "C", "D"],
                    answer: "E",
                    explanation: "Should be dropped.",
                },
                null,
            ]);

            expect(result).toHaveLength(1);
            expect(result[0].answer).toBe("A lock");
        });
    });
});
