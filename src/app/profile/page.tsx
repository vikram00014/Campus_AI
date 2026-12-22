import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ExternalLink,
  Link2,
  Mail,
  Save,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { updateProfile } from "@/app/actions/profile";
import { Button } from "@/components/ui/button";
import { sanitizeHttpUrl } from "@/lib/validation";

interface ProfileCourse {
  id: string;
  course_name: string;
  completion_percentage: number;
  created_at: string;
}

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your student profile, academic goals, and recent learning activity.",
};

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth?next=/profile");

  const { data: courseRows } = await supabase
    .from("courses")
    .select("id, course_name, completion_percentage, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const courses = (courseRows || []) as ProfileCourse[];
  const completedCourses = courses.filter((course) => course.completion_percentage === 100).length;
  const inProgressCourses = courses.filter((course) => course.completion_percentage < 100).length;
  const avgProgress = courses.length
    ? Math.round(
        courses.reduce((total, course) => total + course.completion_percentage, 0) / courses.length
      )
    : 0;

  const resolvedSearch = await searchParams;
  const isUpdated = resolvedSearch.updated === "1";
  const hasError = resolvedSearch.error;

  const fullName = String(user.user_metadata?.full_name || user.email?.split("@")[0] || "");
  const college = String(user.user_metadata?.college || "");
  const learningGoal = String(user.user_metadata?.learning_goal || "");
  const bio = String(user.user_metadata?.bio || "");
  const rawLinkedinUrl = String(user.user_metadata?.linkedin_url || "");
  const safeLinkedinUrl = sanitizeHttpUrl(rawLinkedinUrl);
  const focusArea = String(user.user_metadata?.focus_area || "");

  const errorMessage =
    hasError === "full_name_required"
      ? "Full name is required."
      : hasError === "invalid_linkedin_url"
        ? "Enter a valid http:// or https:// LinkedIn URL."
        : hasError
          ? "Could not save profile changes. Please try again."
          : null;

  const initials =
    fullName
      .split(" ")
      .map((part) => part.trim()[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "ST";

  return (
    <div className="flex-1 py-8 sm:py-10">
      <div className="app-shell space-y-8">
        <header className="surface-card overflow-hidden">
          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-2xl font-medium text-primary-foreground">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-3xl font-medium text-foreground sm:text-4xl">
                {fullName || "Student"}
              </h1>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-primary" />
                  {user.email}
                </span>
                {college && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-primary" />
                    {college}
                  </span>
                )}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 divide-y divide-border border-t border-border bg-muted/25 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <StatCell label="Total courses" value={courses.length} />
            <StatCell label="In progress" value={inProgressCourses} />
            <StatCell label="Completed" value={completedCourses} />
            <StatCell label="Average progress" value={`${avgProgress}%`} />
          </dl>
        </header>

        {isUpdated && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
          >
            <CheckCircle2 className="h-4 w-4" />
            Profile saved.
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <aside className="space-y-6">
            <div className="surface-card overflow-hidden">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-lg font-medium text-foreground">Academic details</h2>
              </div>
              <dl className="divide-y divide-border text-sm">
                <DetailRow label="College" value={college || "Not set"} />
                <DetailRow label="Focus area" value={focusArea || "Not set"} />
                <DetailRow label="Learning goal" value={learningGoal || "Not set"} />
                <DetailRow label="Bio" value={bio || "No bio yet."} />
              </dl>
              {safeLinkedinUrl && (
                <div className="border-t border-border p-4">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <a href={safeLinkedinUrl} target="_blank" rel="noopener noreferrer">
                      <Link2 className="h-3.5 w-3.5" />
                      LinkedIn profile
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              )}
            </div>
          </aside>

          <div className="surface-card overflow-hidden">
            <div className="border-b border-border px-6 py-4">
              <h2 className="text-xl font-medium text-foreground">Edit profile</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your name appears on generated completion certificates.
              </p>
            </div>
            <form action={updateProfile} className="grid gap-4 p-6 md:grid-cols-2">
              <Field label="Full name" htmlFor="profile-full-name">
                <input
                  id="profile-full-name"
                  name="fullName"
                  defaultValue={fullName}
                  required
                  autoComplete="name"
                  className="input-field"
                />
              </Field>
              <Field label="Email" htmlFor="profile-email">
                <input
                  id="profile-email"
                  value={user.email || ""}
                  disabled
                  autoComplete="email"
                  className="input-field opacity-65"
                />
              </Field>
              <Field label="College or university" htmlFor="profile-college">
                <input
                  id="profile-college"
                  name="college"
                  defaultValue={college}
                  placeholder="IIT Bombay, PCCOE"
                  className="input-field"
                />
              </Field>
              <Field label="Primary focus area" htmlFor="profile-focus">
                <input
                  id="profile-focus"
                  name="focusArea"
                  defaultValue={focusArea}
                  placeholder="Systems, Deep Learning, Cloud"
                  className="input-field"
                />
              </Field>
              <Field label="Current learning goal" htmlFor="profile-goal" className="md:col-span-2">
                <textarea
                  id="profile-goal"
                  name="learningGoal"
                  defaultValue={learningGoal}
                  rows={2}
                  placeholder="Finish Operating Systems before end-sem exams"
                  className="input-field resize-none"
                />
              </Field>
              <Field label="Short bio" htmlFor="profile-bio" className="md:col-span-2">
                <textarea
                  id="profile-bio"
                  name="bio"
                  defaultValue={bio}
                  rows={2}
                  placeholder="Interests, strengths, and study style"
                  className="input-field resize-none"
                />
              </Field>
              <Field label="LinkedIn URL" htmlFor="profile-linkedin" className="md:col-span-2">
                <input
                  id="profile-linkedin"
                  name="linkedinUrl"
                  defaultValue={rawLinkedinUrl}
                  type="url"
                  placeholder="https://linkedin.com/in/your-profile"
                  className="input-field"
                />
              </Field>
              <div className="pt-1 md:col-span-2">
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Save changes
                </Button>
              </div>
            </form>
          </div>
        </section>

        <section className="surface-card overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-xl font-medium text-foreground">Recent courses</h2>
          </div>
          {courses.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No courses generated yet. Start with a syllabus PDF to see activity here.
              </p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/courses/create">Create your first course</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {courses.slice(0, 5).map((course) => {
                const complete = course.completion_percentage === 100;
                return (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                        {complete ? (
                          <Trophy className="h-4 w-4 text-success" />
                        ) : (
                          <BookOpen className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {course.course_name}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3">
                          <div
                            className="progress-track flex-1"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={course.completion_percentage}
                          >
                            <div
                              className={complete ? "progress-fill-complete" : "progress-fill"}
                              style={{ width: `${course.completion_percentage}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold tabular text-muted-foreground">
                            {course.completion_percentage}%
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="px-5 py-3.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular text-foreground">{value}</dd>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-5 py-3.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
