import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchCourseData } from "@/app/actions/player";
import { isValidUuid } from "@/lib/validation";
import CoursePlayerClient from "./player-client";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }>;
}): Promise<Metadata> {
    const { id } = await params;
    if (!isValidUuid(id)) {
        return { title: "Course Player" };
    }
    const courseData = await fetchCourseData(id);
    return {
        title: courseData ? courseData.course_name : "Course Player",
    };
}

export default async function CoursePlayerPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ topic?: string }>;
}) {
    const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
    if (!isValidUuid(id)) {
        redirect("/dashboard");
    }

    const courseData = await fetchCourseData(id);

    if (!courseData) {
        redirect("/dashboard");
    }

    const initialTopicId =
        typeof resolvedSearch.topic === "string" && isValidUuid(resolvedSearch.topic)
            ? resolvedSearch.topic
            : undefined;

    return <CoursePlayerClient courseData={courseData} initialTopicId={initialTopicId} />;
}
