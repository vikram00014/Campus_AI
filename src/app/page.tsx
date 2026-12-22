import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  FileText,
  MessageSquareText,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import {
  EditorialArtworkFrame,
  HeroWorkbench,
  LiveCertificatePreview,
} from "@/components/landing-previews";
import { Button } from "@/components/ui/button";

const workflowSteps = [
  {
    number: "1",
    title: "Upload or paste your syllabus",
    detail:
      "Drop in your university PDF or copy unit outlines. Campus AI extracts modules and splits them into 15–45 minute lessons.",
  },
  {
    number: "2",
    title: "Study from one focused workspace",
    detail:
      "Watch matched university lectures, generate concise exam notes on demand, and ask the topic-aware AI tutor when stuck.",
  },
  {
    number: "3",
    title: "Check mastery and certify",
    detail:
      "Take timed practice MCQs with instant explanations, track weak spots, and download a publicly verifiable PDF certificate.",
  },
];

const capabilities = [
  {
    icon: FileText,
    title: "Syllabus parser",
    detail: "Turns unstructured university outlines into sequential, unlockable modules.",
  },
  {
    icon: Youtube,
    title: "Matched lectures",
    detail: "Finds relevant educational videos for each topic without YouTube rabbit holes.",
  },
  {
    icon: BookOpenCheck,
    title: "On-demand revision notes",
    detail: "Produces concise formulas, worked examples, and key takeaways in Markdown.",
  },
  {
    icon: MessageSquareText,
    title: "In-player AI tutor",
    detail: "Answers doubts grounded directly in your active lesson and notes.",
  },
  {
    icon: BarChart3,
    title: "Adaptive study plans",
    detail: "Switches between balanced pacing, 3-day sprints, and exam-tomorrow focus.",
  },
  {
    icon: ShieldCheck,
    title: "Verifiable certificates",
    detail: "Generates a downloadable PDF with a unique public verification ID.",
  },
];

export const metadata: Metadata = {
  title: "Campus AI — Turn your syllabus into a course you will finish",
  description:
    "Upload a university syllabus PDF and study from structured modules, matched lecture videos, concise revision notes, timed practice MCQs, and verifiable certificates.",
};

export default function LandingPage() {
  return (
    <div className="flex-1">
      {/* Hero */}
      <section className="app-shell grid min-h-[min(740px,calc(100vh-4rem))] items-center gap-10 py-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12 lg:py-16">
        <div className="max-w-xl">
          <h1 className="text-balance text-4xl font-medium leading-[1.06] text-foreground sm:text-5xl lg:text-[3.5rem]">
            Turn your syllabus into a course you will finish.
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
            Upload a university PDF and study from structured modules, matched lecture videos,
            concise revision notes, and timed practice sets.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg">
              <Link href="/courses/create">Build your course</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/verify">Verify a certificate</Link>
            </Button>
          </div>
        </div>

        <div className="min-w-0">
          <HeroWorkbench />
        </div>
      </section>

      {/* Workflow — bespoke artwork + hairline-divided sequence */}
      <section className="border-t border-border">
        <div className="app-shell grid items-center gap-10 py-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:py-24">
          <EditorialArtworkFrame />

          <div>
            <h2 className="text-3xl font-medium leading-tight text-foreground sm:text-4xl">
              From raw PDF to exam readiness in three steps.
            </h2>

            <ol className="mt-8 divide-y divide-border border-y border-border">
              {workflowSteps.map((step) => (
                <li key={step.number} className="flex gap-5 py-5">
                  <span className="mt-0.5 font-mono text-sm font-medium text-primary">
                    {`0${step.number}`}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Capabilities — asymmetric typographic index */}
      <section className="border-t border-border">
        <div className="app-shell grid gap-10 py-16 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-14 lg:py-24">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-3xl font-medium leading-tight text-foreground sm:text-4xl">
              Built for the week before finals.
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Every tool stays out of your way until you need it—so study sessions stay calm,
              measurable, and distraction-free.
            </p>
          </div>

          <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {capabilities.map((item) => (
              <div key={item.title} className="border-t border-border pt-5">
                <item.icon className="h-5 w-5 text-primary" />
                <h3 className="mt-3.5 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verifiable certificates */}
      <section className="border-t border-border">
        <div className="app-shell grid items-center gap-10 py-16 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-14 lg:py-24">
          <LiveCertificatePreview />

          <div className="max-w-lg">
            <h2 className="text-3xl font-medium leading-tight text-foreground sm:text-4xl">
              Completion records anyone can verify.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
              Finish every topic in a course to unlock an official downloadable PDF certificate
              stamped with a unique registry ID. Classmates, faculty, or recruiters can confirm it
              in seconds.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline">
                <Link href="/verify">Open verification portal</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet closing band */}
      <section className="border-t border-border py-14 sm:py-16">
        <div className="app-shell">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-primary px-7 py-9 text-primary-foreground dark:border dark:border-primary/25 dark:bg-card dark:text-foreground sm:px-10 sm:py-11 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-3xl font-medium leading-tight text-primary-foreground dark:text-foreground sm:text-4xl">
                Start your semester with a real plan.
              </h2>
              <p className="mt-2 text-sm leading-6 text-primary-foreground/85 dark:text-muted-foreground">
                Upload a syllabus PDF and step into your first lesson in under a minute.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="shrink-0 bg-background text-foreground hover:bg-background/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
            >
              <Link href="/courses/create">Create your first course</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
