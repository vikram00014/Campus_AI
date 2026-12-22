import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  PlayCircle,
  Plus,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { fetchDashboardData, type StudyPlanMode } from "@/app/actions/dashboard";
import { Button } from "@/components/ui/button";
import { CourseDeleteButton } from "@/components/course-delete-button";
import { cn } from "@/lib/utils";

interface DashboardCourse {
  id: string;
  branch: string;
  semester: number;
  course_name: string;
  completion_percentage: number;
  created_at: string;
}

function getLevel(xp: number): string {
  if (xp < 150) return "Rookie";
  if (xp < 450) return "Scholar";
  if (xp < 900) return "Expert";
  if (xp < 2000) return "Master";
  return "Legend";
}

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Track study momentum, daily learning plans, weak topics, and your courses.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; mode?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const rawMode = resolvedSearch.mode || "default";
  const mode: StudyPlanMode =
    rawMode === "tomorrow" || rawMode === "three_day" ? rawMode : "default";
  const data = await fetchDashboardData(mode);

  if (!data) redirect("/auth?next=/dashboard");

  const { courses, stats, insights } = data;
  const typedCourses = courses as DashboardCourse[];
  const query = (resolvedSearch.q || "").trim().toLowerCase();
  const status = resolvedSearch.status || "all";

  const buildHref = (next: { q?: string; status?: string; mode?: string }) => {
    const params = new URLSearchParams();
    const q = next.q ?? resolvedSearch.q ?? "";
    const s = next.status ?? status;
    const m = next.mode ?? mode;
    if (q) params.set("q", q);
    if (s && s !== "all") params.set("status", s);
    if (m && m !== "default") params.set("mode", m);
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  };

  const filteredCourses = typedCourses.filter((course) => {
    const matchesQuery =
      !query ||
      course.course_name.toLowerCase().includes(query) ||
      course.branch.toLowerCase().includes(query) ||
      String(course.semester).includes(query);
    const matchesStatus =
      status === "all" ||
      (status === "completed" && course.completion_percentage === 100) ||
      (status === "in_progress" && course.completion_percentage < 100);
    return matchesQuery && matchesStatus;
  });

  const continueCourse =
    typedCourses.find((course) => course.completion_percentage < 100) || typedCourses[0];
  const levelLabel = getLevel(insights.xpScore);

  return (
    <div className="flex-1 py-8 sm:py-10">
      <div className="app-shell space-y-10">
        {/* Header + quiet inline metrics strip */}
        <header className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-medium text-foreground sm:text-4xl">
                Study workspace
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Pick up where you left off or switch your daily study pace.
              </p>
            </div>
            <Button asChild>
              <Link href="/courses/create">
                <Plus className="h-4 w-4" />
                New course
              </Link>
            </Button>
          </div>

          <dl className="grid grid-cols-2 divide-y divide-border rounded-xl border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <MetricCell icon={Flame} label="Streak" value={`${insights.streakDays}d`} />
            <MetricCell icon={Zap} label="Experience" value={`${insights.xpScore} XP`} sub={levelLabel} />
            <MetricCell
              icon={Clock}
              label="This week"
              value={`${Math.round(insights.weeklyStudyMinutes / 60)}h`}
              sub={`${stats.learningHours}h total`}
            />
            <MetricCell
              icon={Trophy}
              label="Courses completed"
              value={`${stats.completedCourses} / ${stats.totalCourses}`}
            />
          </dl>
        </header>

        {/* Primary Focus Row: Continue Studying + Today's Plan */}
        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          <div className="surface-card flex flex-col justify-between p-6">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Continue studying</p>
              {continueCourse ? (
                <>
                  <h2 className="mt-2 text-2xl font-medium text-foreground sm:text-3xl">
                    {continueCourse.course_name}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Semester {continueCourse.semester}, {continueCourse.branch}
                  </p>

                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Course progress</span>
                      <span className="font-semibold tabular text-foreground">
                        {continueCourse.completion_percentage}%
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={continueCourse.completion_percentage}
                    >
                      <div
                        className={
                          continueCourse.completion_percentage === 100
                            ? "progress-fill-complete"
                            : "progress-fill"
                        }
                        style={{ width: `${continueCourse.completion_percentage}%` }}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={BookOpen}
                  title="No courses yet"
                  text="Upload a syllabus PDF to build your first structured study path."
                  actionHref="/courses/create"
                  actionLabel="Create your first course"
                />
              )}
            </div>

            {continueCourse && (
              <div className="mt-6 flex flex-wrap items-center gap-3 pt-4">
                <Button asChild>
                  <Link href={`/courses/${continueCourse.id}`}>
                    <PlayCircle className="h-4 w-4" />
                    {continueCourse.completion_percentage === 100
                      ? "Review course"
                      : "Continue lesson"}
                  </Link>
                </Button>
                {continueCourse.completion_percentage === 100 && (
                  <Button asChild variant="outline">
                    <a
                      href={`/api/certificates/${continueCourse.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Trophy className="h-4 w-4 text-success" />
                      Download certificate
                    </a>
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="surface-card overflow-hidden">
            <div className="flex flex-col justify-between gap-3 border-b border-border p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-medium text-foreground">{insights.planLabel}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground tabular">
                  {insights.remainingTopics} remaining topics, {insights.avgTopicsPerDay} per day
                  pace
                </p>
              </div>
              <div className="grid shrink-0 grid-cols-3 rounded-lg border border-border bg-muted/80 p-0.5 text-xs">
                {[
                  { label: "Balanced", value: "default" },
                  { label: "Exam", value: "tomorrow" },
                  { label: "3 days", value: "three_day" },
                ].map((option) => (
                  <Link
                    key={option.value}
                    href={buildHref({ mode: option.value })}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-center font-medium text-muted-foreground transition-colors",
                      mode === option.value &&
                        "bg-card font-semibold text-foreground shadow-xs"
                    )}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-2">
              {insights.isFallingBehind && (
                <div className="m-3 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3.5 text-xs leading-5 text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    3-day mode needs {insights.dailyTargetTopics} topics per day. Your current pace
                    is {insights.avgTopicsPerDay} topics per day.
                  </p>
                </div>
              )}

              {insights.todayPlan.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="All caught up"
                  text="No pending unlocked topics right now. Review a finished course or start a new one."
                  actionHref="/courses/create"
                  actionLabel="Create a course"
                />
              ) : (
                <ul className="divide-y divide-border/70">
                  {insights.todayPlan.map((item, index) => (
                    <li key={`${item.courseId}-${item.topicId}-${index}`}>
                      <Link
                        href={`/courses/${item.courseId}?topic=${item.topicId}`}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-lg px-3.5 py-3 transition-colors hover:bg-muted/70",
                          item.isLocked && "pointer-events-none opacity-50"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {item.topicTitle}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {item.courseName}, {item.moduleTitle}
                          </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium tabular text-muted-foreground">
                          {item.isLocked && <Lock className="h-3.5 w-3.5" />}
                          {item.estimatedMinutes}m
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Course Library */}
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-medium text-foreground">Your courses</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Search, continue studying, or download completion certificates.
              </p>
            </div>
            <form
              action="/dashboard"
              method="get"
              className="flex w-full flex-wrap gap-2 md:w-auto"
            >
              <input
                id="dashboard-course-search"
                name="q"
                aria-label="Search courses"
                defaultValue={resolvedSearch.q || ""}
                placeholder="Search courses"
                className="input-field h-9 w-full py-1.5 sm:w-52"
              />
              <select
                id="dashboard-course-status"
                name="status"
                aria-label="Filter by course status"
                defaultValue={status}
                className="input-field h-9 w-full py-1.5 sm:w-auto"
              >
                <option value="all">All status</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
              <input type="hidden" name="mode" value={mode} />
              <Button type="submit" variant="outline" size="sm" className="h-9">
                Filter
              </Button>
              {(query || status !== "all") && (
                <Button asChild variant="ghost" size="sm" className="h-9">
                  <Link href={buildHref({ q: "", status: "all" })}>Reset</Link>
                </Button>
              )}
            </form>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="surface-card">
              <EmptyState
                icon={BookOpen}
                title={typedCourses.length === 0 ? "No courses yet" : "No matching courses"}
                text={
                  typedCourses.length === 0
                    ? "Generate your first structured course from a syllabus PDF."
                    : "Try a different search term or reset your status filter."
                }
                actionHref={typedCourses.length === 0 ? "/courses/create" : "/dashboard"}
                actionLabel={typedCourses.length === 0 ? "Create course" : "Clear filters"}
              />
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </section>

        {/* Revision focus (Weak Topics) */}
        {insights.weakTopics.length > 0 && (
          <section className="surface-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-xl font-medium text-foreground">Focus these next</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Pending topics prioritized for revision.
                </p>
              </div>
              <Target className="h-5 w-5 text-warning" />
            </div>
            <ul className="grid divide-y divide-border/70 sm:grid-cols-2 sm:divide-y-0">
              {insights.weakTopics.map((item, index) => (
                <li
                  key={`${item.courseId}-${item.topicId}-${index}`}
                  className="border-border/70 sm:border-b sm:odd:border-r"
                >
                  <Link
                    href={`/courses/${item.courseId}?topic=${item.topicId}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.topicTitle}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {item.courseName}, {item.moduleTitle}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 text-xs font-medium tabular text-warning">
                      {item.estimatedMinutes}m
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function MetricCell({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="p-4 sm:px-5">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        {label}
      </dt>
      <dd className="mt-1.5 flex items-baseline gap-2">
        <span className="text-xl font-semibold tabular text-foreground">{value}</span>
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
      </dd>
    </div>
  );
}

function CourseCard({ course }: { course: DashboardCourse }) {
  const complete = course.completion_percentage === 100;
  return (
    <article className="surface-card flex flex-col justify-between overflow-hidden">
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3 text-xs">
          <span
            className={cn(
              "rounded-md border px-2 py-0.5 font-medium",
              complete
                ? "border-success/30 bg-success/10 text-success"
                : "border-primary/25 bg-accent text-accent-foreground"
            )}
          >
            {complete ? "Completed" : "In progress"}
          </span>
          <span className="truncate text-muted-foreground">
            Semester {course.semester}, {course.branch}
          </span>
        </div>

        <h3 className="text-base font-semibold leading-snug text-foreground">
          {course.course_name}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Added{" "}
          {new Date(course.created_at).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold tabular text-foreground">
              {course.completion_percentage}%
            </span>
          </div>
          <div
            className="progress-track"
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
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border bg-muted/30 px-4 py-3">
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href={`/courses/${course.id}`}>
            <PlayCircle className="h-3.5 w-3.5" />
            {complete ? "Review" : "Continue"}
          </Link>
        </Button>
        {complete && (
          <Button
            asChild
            variant="outline"
            size="icon"
            aria-label={`Download certificate for ${course.course_name}`}
          >
            <a
              href={`/api/certificates/${course.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Trophy className="h-4 w-4 text-success" />
            </a>
          </Button>
        )}
        <CourseDeleteButton courseId={course.id} courseName={course.course_name} />
      </div>
    </article>
  );
}

function EmptyState({
  icon: Icon,
  title,
  text,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link href={actionHref}>{actionLabel}</Link>
      </Button>
    </div>
  );
}
