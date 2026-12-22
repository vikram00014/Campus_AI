"use client";

import { Brain, CheckSquare, Loader2, Timer } from "lucide-react";
import type { CourseTopic, PracticeQuestion } from "@/app/actions/player";
import { formatTimer, type PracticeDifficulty } from "@/components/player/playlist-utils";
import { cn } from "@/lib/utils";

interface PracticePanelProps {
    activeTopic?: CourseTopic;
    questions: PracticeQuestion[];
    practiceDifficulty: PracticeDifficulty;
    isGeneratingPractice: boolean;
    practiceError: string | null;
    isMockStarted: boolean;
    isMockSubmitted: boolean;
    mockSecondsLeft: number;
    mockAnswers: Record<number, string>;
    mockScore: number;
    mockPercent: number;
    isSyncingProgress: boolean;
    isCompleting: boolean;
    onChangeDifficulty: (difficulty: PracticeDifficulty) => void;
    onGeneratePractice: () => void;
    onStartMock: () => void;
    onSelectAnswer: (questionIndex: number, option: string) => void;
    onSubmitMock: () => void;
    onMarkPracticeDone: () => void;
    onMarkTopicComplete: () => void;
}

export function PracticePanel({
    activeTopic,
    questions,
    practiceDifficulty,
    isGeneratingPractice,
    practiceError,
    isMockStarted,
    isMockSubmitted,
    mockSecondsLeft,
    mockAnswers,
    mockScore,
    mockPercent,
    isSyncingProgress,
    isCompleting,
    onChangeDifficulty,
    onGeneratePractice,
    onStartMock,
    onSelectAnswer,
    onSubmitMock,
    onMarkPracticeDone,
    onMarkTopicComplete,
}: PracticePanelProps) {
    return (
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div className="mb-6 flex flex-col gap-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="mb-1 text-xl font-semibold text-foreground">Practice Mode</h3>
                        <p className="text-sm text-muted-foreground">
                            Timed mock with instant feedback and adaptive difficulty.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <label
                            htmlFor="practice-difficulty"
                            className="text-sm font-medium text-muted-foreground"
                        >
                            Difficulty
                        </label>
                        <select
                            id="practice-difficulty"
                            name="practiceDifficulty"
                            value={practiceDifficulty}
                            onChange={(event) =>
                                onChangeDifficulty(event.target.value as PracticeDifficulty)
                            }
                            className="h-9 rounded-xl border border-border bg-muted px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                        <button
                            type="button"
                            onClick={onGeneratePractice}
                            disabled={!activeTopic || isGeneratingPractice}
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                        >
                            {isGeneratingPractice ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Brain className="h-4 w-4" />
                            )}
                            {questions.length > 0 ? "Regenerate Set" : "Generate Set"}
                        </button>
                    </div>
                </div>

                {questions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={onStartMock}
                            className={cn(
                                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors",
                                isMockStarted
                                    ? "border-primary/25 bg-primary/10 text-primary"
                                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                        >
                            <Timer className="h-4 w-4" />
                            {isMockStarted ? "Running" : "Start Timed Mock"}
                        </button>
                        <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-bold tabular text-muted-foreground">
                            Timer: {formatTimer(mockSecondsLeft)}
                        </span>
                        {isMockSubmitted && (
                            <span
                                className={cn(
                                    "rounded-full border px-2.5 py-1 text-xs font-bold tabular",
                                    mockPercent >= 70
                                        ? "border-success/25 bg-success/10 text-success"
                                        : "border-destructive/25 bg-destructive/10 text-destructive"
                                )}
                            >
                                Score: {mockScore}/{questions.length} ({mockPercent}%)
                            </span>
                        )}
                    </div>
                )}
            </div>

            {practiceError && (
                <p className="mb-4 text-sm font-medium text-destructive">{practiceError}</p>
            )}

            {questions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-10 text-center">
                    <CheckSquare className="mx-auto mb-3 h-10 w-10 text-primary opacity-40" />
                    <p className="text-sm text-muted-foreground">No practice set generated yet.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {questions.map((question, index) => {
                        const selectedAnswer = mockAnswers[index];
                        const isCorrect = selectedAnswer === question.answer;
                        const isRevealed =
                            isMockSubmitted || (!isMockStarted && selectedAnswer !== undefined);

                        return (
                            <div
                                key={`${question.question}-${index}`}
                                className="rounded-xl border border-border bg-muted/50 p-4"
                            >
                                <p className="mb-3 font-medium text-foreground">
                                    {index + 1}. {question.question}
                                </p>
                                <div className="space-y-2 text-sm">
                                    {question.options.map((option, optionIndex) => {
                                        const optionLabel = `${String.fromCharCode(65 + optionIndex)}. ${option}`;
                                        const isSelected = selectedAnswer === option;
                                        const showCorrect = isRevealed && option === question.answer;
                                        const showWrongSelection =
                                            isRevealed && isSelected && option !== question.answer;

                                        return (
                                            <button
                                                key={`${option}-${optionIndex}`}
                                                type="button"
                                                onClick={() => {
                                                    if (!isMockSubmitted) {
                                                        onSelectAnswer(index, option);
                                                    }
                                                }}
                                                disabled={isMockSubmitted}
                                                aria-pressed={isSelected}
                                                className={cn(
                                                    "w-full rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                                                    showCorrect
                                                        ? "border-success/50 bg-success/10 font-medium text-foreground"
                                                        : showWrongSelection
                                                          ? "border-destructive/50 bg-destructive/10 text-foreground"
                                                          : isSelected && !isRevealed
                                                            ? "border-primary/40 bg-primary/10 font-medium text-foreground"
                                                            : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
                                                )}
                                            >
                                                {optionLabel}
                                            </button>
                                        );
                                    })}
                                </div>
                                {isRevealed && (
                                    <div className="mt-3 text-sm" aria-live="polite">
                                        <p
                                            className={cn(
                                                "font-semibold",
                                                isCorrect ? "text-success" : "text-warning"
                                            )}
                                        >
                                            {isCorrect
                                                ? "Correct ✓"
                                                : `Incorrect. Correct: ${question.answer}`}
                                        </p>
                                        {!isCorrect && (
                                            <p className="mt-1 text-muted-foreground">
                                                {question.explanation}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {questions.length > 0 && !isMockSubmitted && (
                <div className="mt-6 text-center">
                    <button
                        type="button"
                        onClick={onSubmitMock}
                        className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                        Submit Mock Test
                    </button>
                </div>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onClick={onMarkPracticeDone}
                    disabled={isSyncingProgress || Boolean(activeTopic?.practiceCompleted)}
                    className={cn(
                        "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                        activeTopic?.practiceCompleted
                            ? "border-success/25 bg-success/10 text-success"
                            : "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
                    )}
                >
                    {isSyncingProgress ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <CheckSquare className="h-4 w-4" />
                    )}
                    {activeTopic?.practiceCompleted ? "Practice Completed ✓" : "Mark Practice Done"}
                </button>
                <button
                    type="button"
                    onClick={onMarkTopicComplete}
                    disabled={!activeTopic || activeTopic.isCompleted || isCompleting}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                    {isCompleting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {activeTopic?.isCompleted ? "Already Completed ✓" : "Complete This Topic"}
                </button>
            </div>
        </div>
    );
}
