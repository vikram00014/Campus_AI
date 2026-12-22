"use server";

import { revalidatePath } from "next/cache";
import { searchYouTubeVideos, type YouTubeVideo } from "@/lib/youtube";
import { createClient } from "@/lib/supabase/server";
import { generateJson, isLlmConfigured } from "@/lib/llm";
import { getErrorMessage } from "@/lib/utils";
import {
    validateAndNormalizeCourseSyllabus,
    type ValidatedCourseSyllabus,
} from "@/lib/validation";

const courseSyllabusResponseSchema = {
    type: "object",
    properties: {
        modules: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    title: { type: "string" },
                    orderIndex: { type: "number" },
                    topics: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                title: { type: "string" },
                                description: { type: "string" },
                                type: { type: "string", enum: ["video", "notes", "task"] },
                                estimatedMinutes: { type: "number" },
                            },
                            required: ["title", "description", "type", "estimatedMinutes"],
                            additionalProperties: false,
                        },
                    },
                },
                required: ["title", "orderIndex", "topics"],
                additionalProperties: false,
            },
        },
        totalEstimatedHours: { type: "number" },
        prerequisites: { type: "array", items: { type: "string" } },
    },
    required: ["modules", "totalEstimatedHours", "prerequisites"],
    additionalProperties: false,
};

type ParsedTopic = ValidatedCourseSyllabus["modules"][number]["topics"][number];
type ParsedModule = ValidatedCourseSyllabus["modules"][number];

type EnrichedTopic = ParsedTopic & {
    videoPlaylists: YouTubeVideo[] | null;
    generatedNotes: null; // Notes are generated on-demand in the player
};

type EnrichedModule = Omit<ParsedModule, "topics"> & {
    topics: EnrichedTopic[];
};

export type GenerateCourseResult =
    | {
        success: true;
        courseId: string;
        duplicate: boolean;
        data?: ValidatedCourseSyllabus & {
            modules: EnrichedModule[];
        };
    }
    | {
        success: false;
        error: string;
    };

function normalizeText(value: string): string {
    return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Server action to parse syllabus raw text and generate the structured course json
 */
export async function generateCourseFromSyllabus(
    courseName: string,
    syllabusRawText: string,
    academicInfo: { year: string; branch: string; semester: number }
): Promise<GenerateCourseResult> {
    try {
        const cleanCourseName = courseName.trim().slice(0, 160);
        const cleanYear = academicInfo.year.trim().slice(0, 60);
        const cleanBranch = academicInfo.branch.trim().slice(0, 120);
        const cleanSemester = Math.max(1, Math.min(12, Math.round(Number(academicInfo.semester) || 1)));
        const cleanRawSyllabus = syllabusRawText.trim();

        if (!cleanCourseName) {
            return { success: false, error: "Please enter a course name before generating." };
        }
        if (!cleanYear || !cleanBranch) {
            return { success: false, error: "Please provide your academic year and branch." };
        }
        if (cleanRawSyllabus.length < 20) {
            return {
                success: false,
                error: "Your syllabus text is too short. Please paste at least a couple of units or topics.",
            };
        }

        const supabase = await createClient();

        // Ensure user is authed
        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        if (!user) {
            return {
                success: false,
                error: "You must be logged in to generate a course. Please log in and try again.",
            };
        }

        // Prevent duplicate course generation for same user + course metadata + syllabus content.
        const { data: candidateCourses } = await supabase
            .from("courses")
            .select("id, course_name, year, branch, semester, syllabus_text")
            .eq("user_id", user.id)
            .eq("semester", cleanSemester);

        const normalizedCourseName = normalizeText(cleanCourseName);
        const normalizedSyllabus = normalizeText(cleanRawSyllabus);
        const normalizedYear = normalizeText(cleanYear);
        const normalizedBranch = normalizeText(cleanBranch);
        const duplicateCourse = (candidateCourses || []).find((course) => {
            const sameYear = normalizeText(course.year || "") === normalizedYear;
            const sameBranch = normalizeText(course.branch || "") === normalizedBranch;
            const sameCourseName = normalizeText(course.course_name || "") === normalizedCourseName;
            const sameSyllabus = normalizeText(course.syllabus_text || "") === normalizedSyllabus;
            return sameYear && sameBranch && sameCourseName && sameSyllabus;
        });

        if (duplicateCourse) {
            return {
                success: true,
                duplicate: true,
                courseId: duplicateCourse.id,
            };
        }

        const cleanSyllabus = cleanRawSyllabus.slice(0, 12000);
        const prompt = `
You are an expert curriculum designer for university engineering students.
Given the following syllabus for "${cleanCourseName}" (${cleanYear}, ${cleanBranch}, Semester ${cleanSemester}), extract the hierarchical structure of Modules and Topics.
Break down each module into atomic topics (15-45 minutes each).
Number modules sequentially starting at orderIndex 1.
Return strictly the requested JSON structure.

SYLLABUS:
${cleanSyllabus}
`;

        // 1. Generate Structured Course Skeleton
        if (!isLlmConfigured()) {
            throw new Error("The AI service is not configured. Please contact support.");
        }

        let extractionResult: ValidatedCourseSyllabus;
        try {
            const raw = await generateJson<unknown>({
                prompt,
                schema: courseSyllabusResponseSchema,
                toolName: "emit_course_structure",
                maxTokens: 4096,
            });
            extractionResult = validateAndNormalizeCourseSyllabus(raw);
        } catch (llmError: unknown) {
            console.error("Course extraction error:", llmError);
            throw new Error(
                "We could not turn this syllabus into modules. Check that the text lists units or topics, then try again."
            );
        }

        // 2. Augment with YouTube videos only (notes are generated on-demand in the player).
        // Only fetch a video for the FIRST topic in each module to conserve quota.
        const enrichedModules: EnrichedModule[] = [];
        for (const mod of extractionResult.modules) {
            const enrichedTopics: EnrichedTopic[] = await Promise.all(
                mod.topics.map(async (topic, topicIndex): Promise<EnrichedTopic> => {
                    if (topicIndex !== 0) {
                        return { ...topic, videoPlaylists: null, generatedNotes: null };
                    }
                    const videos = await searchYouTubeVideos(topic.title, cleanCourseName, 2).catch(
                        (error) => {
                            console.error(`Failed to fetch videos for ${topic.title}:`, error);
                            return [];
                        }
                    );
                    const playableVideos = videos.filter((video) => Boolean(video.videoId));
                    return {
                        ...topic,
                        videoPlaylists: playableVideos.length > 0 ? playableVideos : null,
                        generatedNotes: null,
                    };
                })
            );
            enrichedModules.push({ ...mod, topics: enrichedTopics });
        }

        // 3. Persist to Database
        const { data: courseData, error: courseErr } = await supabase
            .from("courses")
            .insert({
                user_id: user.id,
                year: cleanYear,
                branch: cleanBranch,
                semester: cleanSemester,
                course_name: cleanCourseName,
                syllabus_text: cleanRawSyllabus,
                completion_percentage: 0,
            })
            .select("id")
            .single();

        if (courseErr || !courseData) {
            throw new Error("Failed to save course to database: " + courseErr?.message);
        }

        let insertedModuleCount = 0;
        for (const mod of enrichedModules) {
            const modTopics = mod.topics;

            const { data: moduleData, error: modErr } = await supabase
                .from("modules")
                .insert({
                    course_id: courseData.id,
                    title: mod.title,
                    order_index: mod.orderIndex,
                    estimated_time: modTopics.reduce((acc, topic) => acc + topic.estimatedMinutes, 0),
                    status: mod.orderIndex === 1 ? "in_progress" : "locked",
                })
                .select("id")
                .single();

            if (modErr || !moduleData) {
                console.error("Failed to insert module:", mod.title, modErr?.message);
                continue;
            }

            const topicsToInsert = modTopics.map((topic) => ({
                module_id: moduleData.id,
                title: topic.title,
                notes: topic.generatedNotes,
                video_playlist_json: topic.videoPlaylists,
            }));

            if (topicsToInsert.length > 0) {
                const { error: topicErr } = await supabase.from("topics").insert(topicsToInsert);
                if (topicErr) {
                    console.error("Failed to insert topics for module:", mod.title, topicErr.message);
                } else {
                    insertedModuleCount += 1;
                }
            }
        }

        if (insertedModuleCount === 0) {
            await supabase.from("courses").delete().eq("id", courseData.id).eq("user_id", user.id);
            throw new Error("Could not save generated modules for this course. Please try again.");
        }

        revalidatePath("/dashboard");
        revalidatePath("/profile");

        return {
            success: true,
            duplicate: false,
            courseId: courseData.id,
            data: {
                ...extractionResult,
                modules: enrichedModules,
            },
        };
    } catch (error: unknown) {
        console.error("Failed to generate course:", error);
        return {
            success: false,
            error: getErrorMessage(error) || "Failed to parse syllabus and generate course logic.",
        };
    }
}
