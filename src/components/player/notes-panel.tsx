"use client";

import { FileText, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { CourseTopic } from "@/app/actions/player";
import { cn } from "@/lib/utils";

interface NotesPanelProps {
    activeTopic?: CourseTopic;
    isGeneratingNotes: boolean;
    isSyncingProgress: boolean;
    notesError: string | null;
    onGenerateNotes: () => void;
    onMarkNotesDone: () => void;
}

export function NotesPanel({
    activeTopic,
    isGeneratingNotes,
    isSyncingProgress,
    notesError,
    onGenerateNotes,
    onMarkNotesDone,
}: NotesPanelProps) {
    if (activeTopic?.notes) {
        return (
            <div className="notes-prose max-w-none">
                <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
                    <div className="max-w-prose">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeTopic.notes}</ReactMarkdown>
                    </div>
                    <div className="mt-6">
                        <button
                            type="button"
                            onClick={onMarkNotesDone}
                            disabled={isSyncingProgress || Boolean(activeTopic.notesCompleted)}
                            className={cn(
                                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                                activeTopic.notesCompleted
                                    ? "border-success/25 bg-success/10 text-success"
                                    : "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
                            )}
                        >
                            {isSyncingProgress ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <FileText className="h-4 w-4" />
                            )}
                            {activeTopic.notesCompleted ? "Notes Completed ✓" : "Mark Notes Done"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (isGeneratingNotes) {
        return (
            <div
                className="rounded-2xl border border-border bg-card p-6 sm:p-8"
                aria-busy="true"
                aria-live="polite"
            >
                <span className="sr-only">Generating notes for this topic</span>
                <div className="skeleton h-7 w-2/5" />
                <div className="mt-6 space-y-3">
                    {["w-full", "w-11/12", "w-10/12", "w-full", "w-9/12"].map((width, index) => (
                        <div key={index} className={`skeleton h-4 ${width}`} />
                    ))}
                </div>
                <div className="skeleton mt-8 h-6 w-1/3" />
                <div className="mt-5 space-y-3">
                    {["w-full", "w-10/12", "w-11/12"].map((width, index) => (
                        <div key={index} className={`skeleton h-4 ${width}`} />
                    ))}
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                    Writing notes from trusted sources. This usually takes 20–40 seconds.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-10 text-center sm:p-12">
            <FileText className="mb-4 h-12 w-12 text-primary opacity-35" />
            <h3 className="mb-2 text-xl font-semibold text-foreground">No Notes Available</h3>
            <p className="mb-6 max-w-xs text-sm text-muted-foreground">
                Generate exam-ready Markdown notes for this topic without leaving the page.
            </p>
            {notesError && (
                <p className="mb-3 text-sm font-medium text-destructive">{notesError}</p>
            )}
            <button
                type="button"
                onClick={onGenerateNotes}
                disabled={isGeneratingNotes}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
                {isGeneratingNotes && <Loader2 className="h-4 w-4 animate-spin" />}
                {isGeneratingNotes ? "Generating..." : "Generate Notes"}
            </button>
        </div>
    );
}
