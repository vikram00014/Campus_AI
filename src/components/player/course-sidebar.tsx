"use client";

import type { MutableRefObject } from "react";
import {
    CheckCircle2,
    CheckSquare,
    FileText,
    GraduationCap,
    Lock,
    PlayCircle,
    Trophy,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { CourseModule, CoursePlayerData, CourseTopic } from "@/app/actions/player";
import { getTopicVideos } from "@/components/player/playlist-utils";
import { cn } from "@/lib/utils";

interface CourseSidebarProps {
    courseState: CoursePlayerData;
    activeModule?: CourseModule;
    activeTopic?: CourseTopic;
    topicButtonRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
    onSelectModule: (module: CourseModule) => void;
    onSelectTopic: (module: CourseModule, topic: CourseTopic) => void;
}

export function CourseSidebar({
    courseState,
    activeModule,
    activeTopic,
    topicButtonRefs,
    onSelectModule,
    onSelectTopic,
}: CourseSidebarProps) {
    const isComplete = courseState.completion_percentage === 100;

    return (
        <>
            <div className="shrink-0 border-b border-border p-4">
                <div className="mb-3 flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
                    <h2
                        className="truncate font-serif text-lg font-medium text-foreground"
                        title={courseState.course_name}
                    >
                        {courseState.course_name}
                    </h2>
                </div>
                <div className="mb-1 flex items-center gap-2">
                    <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={courseState.completion_percentage}
                        aria-label="Course completion progress"
                    >
                        <div
                            className={cn(
                                "h-1.5 rounded-full transition-all duration-500",
                                isComplete ? "bg-success" : "progress-glow"
                            )}
                            style={{ width: `${courseState.completion_percentage}%` }}
                        />
                    </div>
                    <span
                        className={cn(
                            "font-mono text-xs font-semibold tabular",
                            isComplete ? "text-success" : "text-primary"
                        )}
                    >
                        {courseState.completion_percentage}%
                    </span>
                </div>
                <p className="text-xs text-muted-foreground">
                    {courseState.modules.length}{" "}
                    {courseState.modules.length === 1 ? "module" : "modules"}
                </p>

                {isComplete && (
                    <a
                        href={`/api/certificates/${courseState.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-xs font-bold text-success transition-colors hover:bg-success/15"
                    >
                        <Trophy className="h-3.5 w-3.5" />
                        Download Certificate (PDF)
                    </a>
                )}
            </div>

            <ScrollArea className="flex-1">
                <div className="space-y-3 p-3">
                    {courseState.modules.map((module, i) => {
                        const isModuleActive = activeModule?.id === module.id;
                        const isLocked = module.status === "locked";
                        const isCompleted = module.status === "completed";
                        const isInProgress = module.status === "in_progress";

                        return (
                            <div key={module.id} className="space-y-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!isLocked) {
                                            onSelectModule(module);
                                        }
                                    }}
                                    disabled={isLocked}
                                    aria-disabled={isLocked}
                                    title={
                                        isLocked
                                            ? "Finish every topic in the previous module to unlock this one."
                                            : module.title
                                    }
                                    className={cn(
                                        "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all duration-200",
                                        isModuleActive
                                            ? "border-primary/25 bg-primary/10 text-primary"
                                            : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                                        isLocked && "cursor-not-allowed opacity-50 hover:bg-transparent"
                                    )}
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div
                                            className={cn(
                                                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                                                isCompleted
                                                    ? "border-transparent bg-primary text-primary-foreground"
                                                    : isModuleActive || isInProgress
                                                      ? "border-primary/40 bg-primary/10 text-primary"
                                                      : "border-transparent bg-border text-muted-foreground"
                                            )}
                                        >
                                            {isCompleted ? (
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                            ) : (
                                                i + 1
                                            )}
                                        </div>
                                        <div className="min-w-0 overflow-hidden">
                                            <p
                                                className={cn(
                                                    "truncate text-sm font-medium",
                                                    isLocked && "text-muted-foreground"
                                                )}
                                            >
                                                {module.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {module.estimated_time || 0}m
                                            </p>
                                        </div>
                                    </div>
                                    {isLocked && (
                                        <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    )}
                                </button>

                                {isModuleActive && !isLocked && (
                                    <div className="ml-10 space-y-0.5 border-l border-primary/20 pl-2">
                                        {module.topics.map((topic) => {
                                            const isTopicActive = activeTopic?.id === topic.id;
                                            const hasTopicVideos = getTopicVideos(topic).length > 0;

                                            return (
                                                <button
                                                    key={topic.id}
                                                    type="button"
                                                    ref={(node) => {
                                                        topicButtonRefs.current[topic.id] = node;
                                                    }}
                                                    onClick={() => onSelectTopic(module, topic)}
                                                    aria-current={isTopicActive ? "step" : undefined}
                                                    className={cn(
                                                        "flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-sm transition-all duration-150",
                                                        isTopicActive
                                                            ? "border-primary/20 bg-primary/10 font-semibold text-foreground"
                                                            : "border-transparent font-normal text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                                                    )}
                                                >
                                                    {topic.isCompleted ? (
                                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                                                    ) : hasTopicVideos ? (
                                                        <PlayCircle className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                                                    ) : topic.notes ? (
                                                        <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    ) : (
                                                        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                    )}
                                                    <span className="truncate">{topic.title}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </ScrollArea>
        </>
    );
}
