"use client";

import { ArrowLeft, ArrowRight, ExternalLink, Loader2, PlayCircle, Zap } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { CourseTopic } from "@/app/actions/player";
import type { PlaylistVideo, TopicTab, VideoDepth } from "@/components/player/playlist-utils";
import { cn } from "@/lib/utils";

interface WatchPanelProps {
    courseName: string;
    activeTopic?: CourseTopic;
    primaryVideo?: PlaylistVideo;
    videoDepth: VideoDepth;
    hasPrevVideo: boolean;
    hasNextVideo: boolean;
    isSyncingProgress: boolean;
    isFetchingVideos: boolean;
    isGeneratingNotes: boolean;
    videosError: string | null;
    onChangeDepth: (depth: VideoDepth) => void;
    onPrevVideo: () => void;
    onNextVideo: () => void;
    onMarkVideoUnderstood: () => void;
    onFetchVideos: () => void;
    onGenerateNotes: () => void;
    onOpenTab: (tab: TopicTab) => void;
}

export function WatchPanel({
    courseName,
    activeTopic,
    primaryVideo,
    videoDepth,
    hasPrevVideo,
    hasNextVideo,
    isSyncingProgress,
    isFetchingVideos,
    isGeneratingNotes,
    videosError,
    onChangeDepth,
    onPrevVideo,
    onNextVideo,
    onMarkVideoUnderstood,
    onFetchVideos,
    onGenerateNotes,
    onOpenTab,
}: WatchPanelProps) {
    const primaryVideoId = primaryVideo?.videoId;
    const isVideoDone = Boolean(activeTopic?.videoProgress && activeTopic.videoProgress >= 90);
    const youtubeSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${courseName} ${activeTopic?.title || ""} lecture tutorial`
    )}`;

    if (!primaryVideo) {
        return (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-10 text-center sm:p-12">
                <PlayCircle className="mb-4 h-12 w-12 text-primary opacity-35" />
                <h3 className="mb-2 text-xl font-semibold text-foreground">No Video Loaded</h3>
                <p className="mb-6 max-w-xs text-sm text-muted-foreground">
                    Videos are fetched on-demand to stay fast. Load lectures now or search directly on YouTube.
                </p>
                {videosError && (
                    <p className="mb-3 text-sm font-medium text-destructive">{videosError}</p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                        type="button"
                        onClick={onFetchVideos}
                        disabled={isFetchingVideos}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                    >
                        {isFetchingVideos ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <PlayCircle className="h-4 w-4" />
                        )}
                        {isFetchingVideos ? "Finding Videos..." : "Load Videos"}
                    </button>
                    <a
                        href={youtubeSearchHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/15"
                    >
                        <ExternalLink className="h-4 w-4" /> Search on YouTube
                    </a>
                </div>
            </div>
        );
    }

    return (
        <>
            {primaryVideoId ? (
                <>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Depth:
                            </span>
                            <div
                                role="group"
                                aria-label="Video depth"
                                className="flex overflow-hidden rounded-xl border border-border bg-card text-sm"
                            >
                                {(["short", "medium", "full"] as VideoDepth[]).map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => onChangeDepth(d)}
                                        aria-pressed={videoDepth === d}
                                        className={cn(
                                            "px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                                            videoDepth === d
                                                ? "bg-primary/15 text-primary"
                                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                        )}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={onPrevVideo}
                                disabled={!hasPrevVideo}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" /> Prev Video
                            </button>
                            <button
                                type="button"
                                onClick={onNextVideo}
                                disabled={!hasNextVideo}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
                            >
                                Next Video <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-foreground shadow-xl">
                        <iframe
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${primaryVideoId}?autoplay=0&rel=0`}
                            title={primaryVideo.title || activeTopic?.title || "Lecture video"}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="absolute inset-0 h-full w-full border-0"
                        />
                    </div>
                </>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center sm:p-12">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                        <PlayCircle className="h-8 w-8" />
                    </div>
                    <h3 className="mb-2 text-xl font-bold text-foreground">
                        {primaryVideo.title || `${activeTopic?.title} Lectures`}
                    </h3>
                    <p className="mb-6 max-w-md text-sm text-muted-foreground">
                        Curated video search is ready. Watch top university lectures and tutorials directly on YouTube with one click.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <a
                            href={primaryVideo.url || youtubeSearchHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl bg-destructive px-6 py-3 text-sm font-semibold text-destructive-foreground shadow-sm transition-opacity hover:opacity-90"
                        >
                            <ExternalLink className="h-4 w-4" /> Watch on YouTube
                        </a>
                        <button
                            type="button"
                            onClick={onFetchVideos}
                            disabled={isFetchingVideos}
                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                        >
                            {isFetchingVideos && <Loader2 className="h-4 w-4 animate-spin" />}
                            Retry Embed
                        </button>
                    </div>
                </div>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-base font-semibold text-foreground">
                        {primaryVideo.title || activeTopic?.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Curated lecture matched to this syllabus topic.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onMarkVideoUnderstood}
                    disabled={isSyncingProgress || isVideoDone}
                    className={cn(
                        "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                        isVideoDone
                            ? "border-success/25 bg-success/10 text-success"
                            : "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
                    )}
                >
                    {isSyncingProgress ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Zap className="h-4 w-4" />
                    )}
                    {isVideoDone ? "Marked Understood" : "Mark as Understood"}
                </button>
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-card p-5">
                <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-semibold text-foreground">Notes + Video Combined View</h4>
                    <button
                        type="button"
                        onClick={() => onOpenTab("read")}
                        className="rounded-lg px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                    >
                        Open Full Notes
                    </button>
                </div>
                {activeTopic?.notes ? (
                    <div className="notes-prose text-sm">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeTopic.notes}</ReactMarkdown>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <span>Notes are not generated yet.</span>
                        <button
                            type="button"
                            onClick={onGenerateNotes}
                            disabled={isGeneratingNotes}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
                        >
                            {isGeneratingNotes && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Generate Notes
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
