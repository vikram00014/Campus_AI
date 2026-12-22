"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  UploadCloud,
} from "lucide-react";
import { extractTextFromPDF } from "@/app/actions/parse-pdf";
import { generateCourseFromSyllabus } from "@/app/actions/course";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, getErrorMessage } from "@/lib/utils";

const DRAFT_KEY = "campus-ai-create-draft-v1";
const JOB_KEY = "campus-ai-create-job-v1";
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MIN_SYLLABUS_CHARS = 20;

interface GenerationPayload {
  year: string;
  branch: string;
  semester: number;
  courseName: string;
  syllabusText: string;
}

interface PersistedDraft {
  year: string;
  branch: string;
  semester: string;
  courseName: string;
  syllabusText: string;
}

interface PersistedJob {
  status: "running" | "error";
  payload: GenerationPayload;
  error?: string;
  updatedAt: number;
}

const stepLabels = ["Academic info", "Course name", "Syllabus"];
const generatingPhases = [
  "Reading syllabus",
  "Structuring modules",
  "Matching lectures",
  "Saving your course",
];

const SAMPLE_SYLLABUS = `Unit 1: Process Management — OS Architecture, Process States, PCB, Context Switching, CPU Scheduling (FCFS, SJF, Priority, Round Robin).
Unit 2: Process Synchronization & Deadlocks — Critical Section Problem, Semaphores, Monitors, Deadlock Prevention, Avoidance (Banker's Algorithm), Detection & Recovery.
Unit 3: Memory Management — Contiguous Allocation, Paging, Segmentation, Virtual Memory, Demand Paging, Page Replacement Algorithms (FIFO, LRU, Optimal).`;

function formatFileSize(file: File): string {
  const mb = file.size / (1024 * 1024);
  return `${mb.toFixed(mb >= 1 ? 1 : 2)} MB`;
}

export function CreateCourseWizard() {
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [formData, setFormData] = useState({
    year: "",
    branch: "",
    semester: "",
    courseName: "",
    syllabusFile: null as File | null,
    syllabusText: "",
  });
  const hasRestoredState = useRef(false);

  const saveDraft = (draft: PersistedDraft) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  };

  const saveJob = (job: PersistedJob) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(JOB_KEY, JSON.stringify(job));
    }
  };

  const clearJob = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(JOB_KEY);
    }
  };

  const runGeneration = useCallback(async (payload: GenerationPayload) => {
    setIsGenerating(true);
    setGenerationError(null);
    setPhaseIndex(0);
    setStep(3);
    saveJob({ status: "running", payload, updatedAt: Date.now() });

    try {
      const result = await generateCourseFromSyllabus(payload.courseName, payload.syllabusText, {
        year: payload.year,
        branch: payload.branch,
        semester: payload.semester,
      });

      if (!result.success) throw new Error(result.error);

      clearJob();
      window.location.href = `/courses/${result.courseId}`;
    } catch (error) {
      const message = getErrorMessage(error);
      setGenerationError(message);
      clearJob();
      setIsGenerating(false);
    }
  }, []);

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setPhaseIndex((current) => Math.min(current + 1, generatingPhases.length - 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  useEffect(() => {
    saveDraft({
      year: formData.year,
      branch: formData.branch,
      semester: formData.semester,
      courseName: formData.courseName,
      syllabusText: formData.syllabusText,
    });
  }, [
    formData.year,
    formData.branch,
    formData.semester,
    formData.courseName,
    formData.syllabusText,
  ]);

  useEffect(() => {
    if (typeof window === "undefined" || hasRestoredState.current) return;
    hasRestoredState.current = true;

    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      try {
        const parsed = JSON.parse(rawDraft) as PersistedDraft;
        setFormData((previous) => ({
          ...previous,
          year: parsed.year || previous.year,
          branch: parsed.branch || previous.branch,
          semester: parsed.semester || previous.semester,
          courseName: parsed.courseName || previous.courseName,
          syllabusText: parsed.syllabusText || previous.syllabusText,
        }));
      } catch {
        localStorage.removeItem(DRAFT_KEY);
      }
    }

    const rawJob = localStorage.getItem(JOB_KEY);
    if (!rawJob) return;

    try {
      const parsed = JSON.parse(rawJob) as PersistedJob;
      setFormData((previous) => ({
        ...previous,
        year: parsed.payload.year || previous.year,
        branch: parsed.payload.branch || previous.branch,
        semester: String(parsed.payload.semester || previous.semester),
        courseName: parsed.payload.courseName || previous.courseName,
        syllabusText: parsed.payload.syllabusText || previous.syllabusText,
        syllabusFile: null,
      }));
      setStep(3);

      if (parsed.status === "running") {
        void runGeneration(parsed.payload);
      }
    } catch {
      localStorage.removeItem(JOB_KEY);
    }
  }, [runGeneration]);

  const trimmedSyllabusLength = formData.syllabusText.trim().length;
  const semesterNum = parseInt(formData.semester, 10);
  const isSemesterValid = !Number.isNaN(semesterNum) && semesterNum >= 1 && semesterNum <= 12;

  const canContinue =
    (step === 1 &&
      formData.year.trim().length > 0 &&
      formData.branch.trim().length > 0 &&
      isSemesterValid) ||
    (step === 2 && formData.courseName.trim().length > 0) ||
    (step === 3 &&
      (Boolean(formData.syllabusFile) || trimmedSyllabusLength >= MIN_SYLLABUS_CHARS));

  const disabledHint = !canContinue
    ? step === 1
      ? "Enter your year, branch, and a semester between 1 and 12."
      : step === 2
        ? "Enter the course name to continue."
        : "Upload a PDF or paste at least 20 characters of syllabus text."
    : null;

  const handleGenerate = async () => {
    if (!canContinue || isGenerating) return;
    setIsGenerating(true);
    setGenerationError(null);
    setPhaseIndex(0);

    try {
      let extractedText = formData.syllabusText;

      if (formData.syllabusFile) {
        const pdfData = new FormData();
        pdfData.append("file", formData.syllabusFile);
        const extractResult = await extractTextFromPDF(pdfData);
        if (!extractResult.success || !extractResult.text) {
          throw new Error(extractResult.error || "Could not read this PDF.");
        }
        extractedText = extractResult.text;
      }

      if (extractedText.trim().length < MIN_SYLLABUS_CHARS) {
        throw new Error(
          "Upload a PDF or paste at least 20 characters of syllabus text before generating."
        );
      }

      await runGeneration({
        year: formData.year.trim(),
        branch: formData.branch.trim(),
        semester: semesterNum || 1,
        courseName: formData.courseName.trim(),
        syllabusText: extractedText,
      });
    } catch (error) {
      setGenerationError(getErrorMessage(error));
      setIsGenerating(false);
    }
  };

  const setFile = (file?: File) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setGenerationError("That file isn't a PDF. Upload a PDF syllabus or paste the text instead.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setGenerationError(
        "That PDF is larger than 10 MB. Try a smaller file or paste the syllabus text."
      );
      return;
    }
    setGenerationError(null);
    setFormData((previous) => ({ ...previous, syllabusFile: file, syllabusText: "" }));
  };

  return (
    <div className="flex-1 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl px-5 sm:px-6">
        <div className="mb-6">
          <h1 className="text-3xl font-medium text-foreground sm:text-4xl">
            Build a new course
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Three short steps to turn your syllabus into an interactive study workspace.
          </p>
        </div>

        {/* Clean horizontal step indicator across all screen sizes */}
        <ol
          aria-label="Course creation steps"
          className="mb-6 grid grid-cols-3 gap-2"
        >
          {stepLabels.map((label, index) => {
            const number = index + 1;
            const complete = step > number;
            const active = step === number;
            return (
              <li
                key={label}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors",
                  active
                    ? "border-primary/40 bg-accent/60"
                    : "border-border bg-card"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    complete
                      ? "bg-success text-success-foreground"
                      : active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {complete ? <CheckCircle2 className="h-3.5 w-3.5" /> : number}
                </span>
                <span
                  className={cn(
                    "truncate text-xs font-medium sm:text-sm",
                    active ? "font-semibold text-foreground" : "text-muted-foreground"
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>

        <section className="surface-card overflow-hidden">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <h2 className="text-xl font-medium text-foreground sm:text-2xl">
              {isGenerating
                ? "Assembling your course"
                : step === 1
                  ? "Academic context"
                  : step === 2
                    ? "Official course name"
                    : "Syllabus source"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isGenerating
                ? "Keep this tab open—most courses finish in 30 to 60 seconds."
                : step === 1
                  ? "Sets pacing and examples for your degree level."
                  : step === 2
                    ? "Use the subject name from your syllabus for stronger lecture matches."
                    : "Upload a PDF up to 10 MB or paste your unit outline."}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            {generationError && !isGenerating && (
              <div
                role="alert"
                className="mb-5 flex gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Course generation did not finish.</p>
                  <p className="mt-1 text-xs leading-5 opacity-90">{generationError}</p>
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="generating"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className="py-4"
                >
                  <div className="mb-5 flex items-center gap-3 text-sm font-medium text-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    Working through your syllabus...
                  </div>
                  <ol className="divide-y divide-border rounded-lg border border-border">
                    {generatingPhases.map((phase, index) => (
                      <li key={phase} className="flex items-center justify-between px-4 py-3 text-sm">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                              index < phaseIndex
                                ? "bg-success text-success-foreground"
                                : index === phaseIndex
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground"
                            )}
                          >
                            {index < phaseIndex ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              index + 1
                            )}
                          </span>
                          <span className={index <= phaseIndex ? "font-medium text-foreground" : "text-muted-foreground"}>
                            {phase}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {index === phaseIndex
                            ? "In progress"
                            : index < phaseIndex
                              ? "Done"
                              : "Queued"}
                        </span>
                      </li>
                    ))}
                  </ol>
                </motion.div>
              ) : step === 1 ? (
                <StepMotion key="step-1">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Current year" htmlFor="academic-year">
                      <Input
                        id="academic-year"
                        name="year"
                        value={formData.year}
                        onChange={(event) =>
                          setFormData({ ...formData, year: event.target.value })
                        }
                        placeholder="Third Year"
                      />
                    </Field>
                    <Field label="Semester (1–12)" htmlFor="academic-semester">
                      <Input
                        id="academic-semester"
                        name="semester"
                        type="number"
                        min={1}
                        max={12}
                        inputMode="numeric"
                        value={formData.semester}
                        onChange={(event) =>
                          setFormData({ ...formData, semester: event.target.value })
                        }
                        placeholder="6"
                      />
                    </Field>
                    <Field label="Branch or major" htmlFor="academic-branch" className="sm:col-span-2">
                      <Input
                        id="academic-branch"
                        name="branch"
                        value={formData.branch}
                        onChange={(event) =>
                          setFormData({ ...formData, branch: event.target.value })
                        }
                        placeholder="Computer Science"
                      />
                    </Field>
                  </div>
                </StepMotion>
              ) : step === 2 ? (
                <StepMotion key="step-2">
                  <Field label="Course name" htmlFor="course-name">
                    <Input
                      id="course-name"
                      name="courseName"
                      autoFocus
                      value={formData.courseName}
                      onChange={(event) =>
                        setFormData({ ...formData, courseName: event.target.value })
                      }
                      placeholder="Operating Systems"
                    />
                  </Field>
                </StepMotion>
              ) : (
                <StepMotion key="step-3">
                  <Tabs defaultValue={formData.syllabusText ? "paste" : "upload"}>
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="upload">
                        <UploadCloud className="h-4 w-4" />
                        Upload PDF
                      </TabsTrigger>
                      <TabsTrigger value="paste">
                        <Type className="h-4 w-4" />
                        Paste text
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="upload" className="pt-4">
                      <label
                        htmlFor="syllabus-pdf-upload"
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDragActive(true);
                        }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={(event) => {
                          event.preventDefault();
                          setDragActive(false);
                          setFile(event.dataTransfer.files?.[0]);
                        }}
                        className={cn(
                          "flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/40 p-6 text-center transition-colors hover:border-primary/50 hover:bg-muted/70",
                          dragActive && "border-primary bg-accent/50"
                        )}
                      >
                        <UploadCloud className="h-8 w-8 text-primary" />
                        <p className="mt-3 text-sm font-semibold text-foreground">
                          Drop your PDF syllabus here, or click to browse
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">PDF files up to 10 MB</p>
                        <input
                          id="syllabus-pdf-upload"
                          name="syllabusFile"
                          type="file"
                          accept="application/pdf"
                          className="sr-only"
                          onChange={(event) => setFile(event.target.files?.[0])}
                        />
                      </label>
                      {formData.syllabusFile && (
                        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <FileText className="h-4 w-4 shrink-0 text-primary" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {formData.syllabusFile.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatFileSize(formData.syllabusFile)}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setFormData({ ...formData, syllabusFile: null })}
                            aria-label="Remove selected file"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </TabsContent>
                    <TabsContent value="paste" className="pt-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <label
                          htmlFor="syllabus-text-input"
                          className="text-xs font-medium text-muted-foreground"
                        >
                          Syllabus outline
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              syllabusText: SAMPLE_SYLLABUS,
                              syllabusFile: null,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <Sparkles className="h-3 w-3" />
                          Load sample syllabus
                        </button>
                      </div>
                      <textarea
                        id="syllabus-text-input"
                        name="syllabusText"
                        value={formData.syllabusText}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            syllabusText: event.target.value,
                            syllabusFile: null,
                          })
                        }
                        placeholder="Paste units, modules, and topics here (at least 20 characters)..."
                        className="input-field min-h-48 resize-y font-mono text-xs leading-6 sm:text-sm"
                      />
                      <p className="mt-2 text-xs tabular text-muted-foreground">
                        {trimmedSyllabusLength} characters
                        {trimmedSyllabusLength < MIN_SYLLABUS_CHARS
                          ? ` (${MIN_SYLLABUS_CHARS - trimmedSyllabusLength} more required)`
                          : ", ready to generate"}
                      </p>
                    </TabsContent>
                  </Tabs>
                </StepMotion>
              )}
            </AnimatePresence>
          </div>

          <div className="border-t border-border bg-muted/25 px-5 py-4 sm:px-6">
            {disabledHint && !isGenerating && (
              <p className="mb-3 text-xs text-muted-foreground">{disabledHint}</p>
            )}
            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((current) => Math.max(current - 1, 1))}
                disabled={step === 1 || isGenerating}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              {step < 3 ? (
                <Button
                  type="button"
                  onClick={() => setStep((current) => Math.min(current + 1, 3))}
                  disabled={!canContinue}
                >
                  Continue
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!canContinue || isGenerating}
                >
                  {generationError ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      Retry generation
                    </>
                  ) : (
                    "Generate course"
                  )}
                </Button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function StepMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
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
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
