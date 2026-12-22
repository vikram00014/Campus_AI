"use client";

import { useState } from "react";
import Image from "next/image";
import { Award, CheckCircle2, FileText, PlayCircle, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const MODULES = [
  {
    num: "01",
    title: "Processes and CPU scheduling",
    minutes: "75 min",
    topics: ["Process control block", "Round robin and SJF"],
    state: "done" as const,
  },
  {
    num: "02",
    title: "Synchronization and deadlocks",
    minutes: "90 min",
    topics: ["Mutexes and semaphores", "Banker's algorithm"],
    state: "active" as const,
  },
  {
    num: "03",
    title: "Virtual memory and paging",
    minutes: "80 min",
    topics: ["Page tables and TLB", "LRU replacement"],
    state: "next" as const,
  },
];

const SAMPLE_QUESTION = {
  prompt: "Which condition is NOT required for a deadlock to occur?",
  options: [
    "Mutual exclusion",
    "Hold and wait",
    "Preemptive resource allocation",
    "Circular wait",
  ],
  answer: "Preemptive resource allocation",
  explanation:
    "Deadlock requires non-preemptive resources. Allowing preemption breaks one of the four Coffman conditions.",
};

export function HeroWorkbench() {
  const [tab, setTab] = useState<"modules" | "syllabus" | "quiz">("modules");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            Operating Systems
          </p>
          <p className="text-xs text-muted-foreground">Semester 6, Computer Science</p>
        </div>

        <div
          role="tablist"
          aria-label="Course studio preview"
          className="inline-flex rounded-lg border border-border bg-muted/80 p-0.5 text-xs"
        >
          {(
            [
              ["modules", "Course plan"],
              ["syllabus", "Source PDF"],
              ["quiz", "Quick check"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-[background-color,color] duration-150",
                tab === id
                  ? "bg-card font-semibold text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5">
        {tab === "modules" && (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress across 3 modules</span>
                <span className="font-semibold tabular text-foreground">42%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: "42%" }} />
              </div>
            </div>

            <div className="divide-y divide-border rounded-lg border border-border">
              {MODULES.map((mod) => (
                <div
                  key={mod.num}
                  className={cn(
                    "p-3.5 transition-colors",
                    mod.state === "active" && "bg-accent/45"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                          mod.state === "done"
                            ? "bg-success text-success-foreground"
                            : mod.state === "active"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                        )}
                      >
                        {mod.state === "done" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          mod.num.slice(1)
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{mod.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {mod.topics.join(", ")}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs tabular text-muted-foreground">
                      {mod.minutes}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle className="h-3.5 w-3.5 text-primary" />
                Matched university lectures
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Revision notes and practice sets
              </span>
            </div>
          </div>
        )}

        {tab === "syllabus" && (
          <div className="space-y-3">
            <div className="rounded-lg border border-dashed border-border bg-muted/50 p-4 font-mono text-xs leading-6 text-muted-foreground">
              <p className="font-sans text-xs font-semibold text-foreground">
                CS301_Operating_Systems_Syllabus.pdf
              </p>
              <p className="mt-2">
                Unit 1: Process states, PCB, context switching, FCFS, SJF, Priority, Round Robin.
              </p>
              <p className="mt-1.5">
                Unit 2: Critical section, semaphores, monitors, deadlock prevention, Banker&apos;s
                algorithm.
              </p>
              <p className="mt-1.5">
                Unit 3: Contiguous allocation, paging, TLB, virtual memory, LRU replacement.
              </p>
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              Campus AI splits dense syllabus outlines into 15–45 minute lessons and pairs each
              topic with lectures, structured notes, and quizzes.
            </p>
          </div>
        )}

        {tab === "quiz" && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">{SAMPLE_QUESTION.prompt}</p>
            <div className="space-y-2">
              {SAMPLE_QUESTION.options.map((option) => {
                const isSelected = selectedOption === option;
                const isCorrect = option === SAMPLE_QUESTION.answer;
                const showCorrect = selectedOption !== null && isCorrect;
                const showWrong = isSelected && !isCorrect;

                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedOption(option)}
                    aria-pressed={isSelected}
                    className={cn(
                      "w-full rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors",
                      showCorrect
                        ? "border-success/50 bg-success/10 text-foreground"
                        : showWrong
                          ? "border-destructive/50 bg-destructive/10 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {selectedOption && (
              <p
                aria-live="polite"
                className="rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs leading-5 text-muted-foreground"
              >
                <span
                  className={cn(
                    "font-semibold",
                    selectedOption === SAMPLE_QUESTION.answer
                      ? "text-success"
                      : "text-warning"
                  )}
                >
                  {selectedOption === SAMPLE_QUESTION.answer ? "Correct. " : "Not quite. "}
                </span>
                {SAMPLE_QUESTION.explanation}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function EditorialArtworkFrame() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative aspect-[4/3] w-full">
        <Image
          src="/editorial-study-desk.jpg"
          alt="Minimalist architectural illustration of structured course modules ascending from a syllabus"
          fill
          sizes="(max-width: 1024px) 100vw, 48vw"
          className="object-cover dark:hidden"
        />
        <Image
          src="/editorial-study-desk-dark.jpg"
          alt="Minimalist dark architectural illustration of structured course modules ascending from a syllabus"
          fill
          sizes="(max-width: 1024px) 100vw, 48vw"
          className="hidden object-cover dark:block"
        />
      </div>
    </div>
  );
}

export function LiveCertificatePreview() {
  return (
    <div className="surface-card p-3 sm:p-4">
      <div className="relative overflow-hidden rounded-lg border border-primary/30 bg-background p-5 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1 bg-primary" />

        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div>
            <p className="font-serif text-base font-medium text-foreground">Campus AI</p>
            <p className="text-xs text-muted-foreground">Academic Completion Record</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        </div>

        <div className="py-6 text-center">
          <p className="text-xs text-muted-foreground">Awarded to</p>
          <p className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-foreground">
            Aarav Deshmukh
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            for completing all course modules and assessments in
          </p>
          <p className="mt-2 inline-block rounded-md border border-primary/25 bg-accent px-3.5 py-1 text-sm font-semibold text-accent-foreground">
            Operating Systems and Concurrency
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-center">
          <div className="px-2">
            <p className="text-xs text-muted-foreground">Grade</p>
            <p className="mt-0.5 text-base font-semibold text-foreground">A+</p>
          </div>
          <div className="px-2">
            <p className="text-xs text-muted-foreground">Completion</p>
            <p className="mt-0.5 text-base font-semibold text-success tabular">100%</p>
          </div>
          <div className="px-2">
            <p className="text-xs text-muted-foreground">Study time</p>
            <p className="mt-0.5 text-base font-semibold text-foreground tabular">18 hrs</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs">
          <div>
            <p className="text-muted-foreground">Verification ID</p>
            <p className="mt-0.5 font-mono font-medium text-foreground">CAI-8F2A91C4</p>
          </div>
          <div className="flex items-center gap-2 text-right">
            <Award className="h-4 w-4 text-warning" />
            <div>
              <p className="font-semibold text-foreground">Public Registry</p>
              <p className="text-muted-foreground">campus-ai/verify</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
