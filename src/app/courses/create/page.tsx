import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CreateCourseWizard } from "./create-course-wizard";

export const metadata: Metadata = {
  title: "Generate Course",
  description:
    "Upload your university syllabus PDF or paste raw topics to build a structured AI course.",
};

export default async function CourseCreatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?next=/courses/create");
  }

  return <CreateCourseWizard />;
}
