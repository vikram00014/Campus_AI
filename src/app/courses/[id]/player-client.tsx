"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckSquare,
    ChevronRight,
    FileText,
    Keyboard,
    Loader2,
    Menu,
    PlayCircle,
    Trophy,
    X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
    fetchTopicVideosOnDemand,
    generatePracticeQuestions,
    generateTopicNotesOnDemand,
    markTopicAsComplete,
    updateTopicProgress,
    type CourseModule,
    type CoursePlayerData,
    type CourseTopic,
    type PracticeQuestion,
} from "@/app/actions/player";
import { askTopicQuestion } from "@/app/actions/ai-chat";
import { useToast } from "@/components/ui/toast";
import {
    getDepthVideoIndex,
    getPreferredTab,
    getTopicVideos,
    type PracticeDifficulty,
    type TopicTab,
    type VideoDepth,
} from "@/components/player/playlist-utils";
import { CourseSidebar } from "@/components/player/course-sidebar";
import { WatchPanel } from "@/components/player/watch-panel";
import { NotesPanel } from "@/components/player/notes-panel";
import { PracticePanel } from "@/components/player/practice-panel";
import { AiTutorDrawer, type ChatMessage } from "@/components/player/ai-tutor-drawer";
import { ShortcutsModal } from "@/components/player/shortcuts-modal";
import { cn } from "@/lib/utils";

interface PlayerProps {
    courseData: CoursePlayerData;
    initialTopicId?: string;
}

interface TopicPointer {
    moduleId: string;
    topicId: string;
}

const LAST_TOPIC_KEY_PREFIX = "campus-ai-last-topic-";
const DEFAULT_MOCK_SECONDS = 10 * 60;

function resolveInitialSelection(
    courseData: CoursePlayerData,
    initialTopicId?: string
): { module?: CourseModule; topic?: CourseTopic } {
    if (initialTopicId) {
        const matchedModule = courseData.modules.find(
            (module) =>
                module.status !== "locked" &&
                module.topics.some((topic) => topic.id === initialTopicId)
        );
        const matchedTopic = matchedModule?.topics.find((topic) => topic.id === initialTopicId);
        if (matchedModule && matchedTopic) {
            return { module: matchedModule, topic: matchedTopic };
        }
    }

    const fallbackModule =
        courseData.modules.find(
            (module) => module.status === "in_progress" || module.status === "completed"
        ) || courseData.modules[0];
    const fallbackTopic =
        fallbackModule?.topics.find((topic) => !topic.isCompleted) || fallbackModule?.topics[0];

    return { module: fallbackModule, topic: fallbackTopic };
}

export default function CoursePlayerClient({ courseData, initialTopicId }: PlayerProps) {
    const initialSelection = resolveInitialSelection(courseData, initialTopicId);

    const { showToast } = useToast();
    const [courseState, setCourseState] = useState<CoursePlayerData>(courseData);
    const [activeModule, setActiveModule] = useState<CourseModule | undefined>(
        initialSelection.module
    );
    const [activeTopic, setActiveTopic] = useState<CourseTopic | undefined>(
        initialSelection.topic
    );
    const [activeTab, setActiveTab] = useState<TopicTab>(getPreferredTab(initialSelection.topic));
    const [isCompleting, setIsCompleting] = useState(false);
    const [isSyncingProgress, setIsSyncingProgress] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [isGeneratingPractice, setIsGeneratingPractice] = useState(false);
    const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
    const [isFetchingVideos, setIsFetchingVideos] = useState(false);
    const [practiceError, setPracticeError] = useState<string | null>(null);
    const [notesError, setNotesError] = useState<string | null>(null);
    const [videosError, setVideosError] = useState<string | null>(null);
    const [practiceByTopic, setPracticeByTopic] = useState<Record<string, PracticeQuestion[]>>({});
    const [videoDepth, setVideoDepth] = useState<VideoDepth>("medium");
    const [manualVideoIndex, setManualVideoIndex] = useState<number | null>(null);
    const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>("medium");
    const [isMockStarted, setIsMockStarted] = useState(false);
    const [isMockSubmitted, setIsMockSubmitted] = useState(false);
    const [mockSecondsLeft, setMockSecondsLeft] = useState(DEFAULT_MOCK_SECONDS);
    const [mockAnswers, setMockAnswers] = useState<Record<number, string>>({});
    const topicButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const hasRestoredTopicRef = useRef(false);
    const isSyncingProgressRef = useRef(false);

    // AI Chat overlay state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatQuestion, setChatQuestion] = useState("");
    const [isChatLoading, setIsChatLoading] = useState(false);
    const chatInputRef = useRef<HTMLInputElement>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

    // Mobile sidebar & shortcuts modal state
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

    const lastTopicKey = `${LAST_TOPIC_KEY_PREFIX}${courseState.id}`;
    const tabByTopicRef = useRef<Record<string, TopicTab>>({});

    // Keyed on topic id so progress syncs do not reset the active tab mid-study.
    useEffect(() => {
        if (!activeTopic) return;
        const remembered = tabByTopicRef.current[activeTopic.id];
        setActiveTab(remembered ?? getPreferredTab(activeTopic));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTopic?.id]);

    const selectTab = useCallback(
        (tab: TopicTab) => {
            setActiveTab(tab);
            if (activeTopic) {
                tabByTopicRef.current[activeTopic.id] = tab;
            }
        },
        [activeTopic]
    );

    useEffect(() => {
        setPracticeError(null);
        setNotesError(null);
        setVideosError(null);
        setManualVideoIndex(null);
        setIsMockStarted(false);
        setIsMockSubmitted(false);
        setMockSecondsLeft(DEFAULT_MOCK_SECONDS);
        setMockAnswers({});
    }, [activeTopic?.id]);

    const moduleMap = useMemo(
        () => new Map(courseState.modules.map((module) => [module.id, module])),
        [courseState.modules]
    );

    const topicPointers = useMemo<TopicPointer[]>(() => {
        return courseState.modules
            .filter((module) => module.status !== "locked")
            .flatMap((module) =>
                module.topics.map((topic) => ({
                    moduleId: module.id,
                    topicId: topic.id,
                }))
            );
    }, [courseState.modules]);

    const currentTopicIndex = useMemo(() => {
        if (!activeTopic) return -1;
        return topicPointers.findIndex((pointer) => pointer.topicId === activeTopic.id);
    }, [activeTopic, topicPointers]);

    const canGoPrev = currentTopicIndex > 0;
    const canGoNext = currentTopicIndex >= 0 && currentTopicIndex < topicPointers.length - 1;

    const moveToPointer = useCallback(
        (targetIndex: number) => {
            const pointer = topicPointers[targetIndex];
            if (!pointer) return;
            const nextModule = moduleMap.get(pointer.moduleId);
            const nextTopic = nextModule?.topics.find((topic) => topic.id === pointer.topicId);
            if (!nextModule || !nextTopic) return;
            setActiveModule(nextModule);
            setActiveTopic(nextTopic);
        },
        [moduleMap, topicPointers]
    );

    const handlePreviousTopic = useCallback(() => {
        if (canGoPrev) moveToPointer(currentTopicIndex - 1);
    }, [canGoPrev, currentTopicIndex, moveToPointer]);

    const handleNextTopic = useCallback(() => {
        if (canGoNext) moveToPointer(currentTopicIndex + 1);
    }, [canGoNext, currentTopicIndex, moveToPointer]);

    // Restore last studied topic unless the user arrived via an explicit ?topic= deep link
    useEffect(() => {
        if (typeof window === "undefined" || hasRestoredTopicRef.current) return;
        hasRestoredTopicRef.current = true;
        if (initialTopicId) return;

        const rawSaved = window.localStorage.getItem(lastTopicKey);
        if (!rawSaved) return;

        try {
            const parsed = JSON.parse(rawSaved) as { moduleId?: string; topicId?: string };
            const savedModule = parsed.moduleId ? moduleMap.get(parsed.moduleId) : undefined;
            const fallbackModule = courseState.modules.find((module) =>
                module.topics.some((topic) => topic.id === parsed.topicId)
            );
            const moduleToUse = savedModule || fallbackModule;
            const topicToUse = moduleToUse?.topics.find((topic) => topic.id === parsed.topicId);
            if (moduleToUse && topicToUse && moduleToUse.status !== "locked") {
                setActiveModule(moduleToUse);
                setActiveTopic(topicToUse);
            }
        } catch {
            window.localStorage.removeItem(lastTopicKey);
        }
    }, [courseState.modules, initialTopicId, lastTopicKey, moduleMap]);

    useEffect(() => {
        if (typeof window === "undefined" || !activeModule || !activeTopic) return;
        window.localStorage.setItem(
            lastTopicKey,
            JSON.stringify({
                moduleId: activeModule.id,
                topicId: activeTopic.id,
                savedAt: Date.now(),
            })
        );
    }, [activeModule, activeTopic, lastTopicKey]);

    useEffect(() => {
        if (!activeTopic) return;
        const node = topicButtonRefs.current[activeTopic.id];
        node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, [activeTopic]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented) return;
            const target = event.target as HTMLElement | null;
            const tag = target?.tagName;
            const isTypingElement =
                tag === "INPUT" ||
                tag === "TEXTAREA" ||
                tag === "SELECT" ||
                Boolean(target?.isContentEditable);

            if (event.key === "Escape") {
                setIsShortcutsOpen(false);
                setIsChatOpen(false);
                setIsSidebarOpen(false);
                return;
            }
            if (isTypingElement) return;

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                handlePreviousTopic();
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                handleNextTopic();
            } else if (event.key === "?") {
                event.preventDefault();
                setIsShortcutsOpen(true);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [handleNextTopic, handlePreviousTopic]);

    useEffect(() => {
        if (!isMockStarted || isMockSubmitted) return;
        if (mockSecondsLeft <= 0) {
            setIsMockStarted(false);
            setIsMockSubmitted(true);
            return;
        }
        const timer = window.setInterval(() => {
            setMockSecondsLeft((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [isMockStarted, isMockSubmitted, mockSecondsLeft]);

    const activeTopicVideos = useMemo(() => getTopicVideos(activeTopic), [activeTopic]);
    const depthVideoIndex = useMemo(
        () => getDepthVideoIndex(videoDepth, activeTopicVideos.length),
        [videoDepth, activeTopicVideos.length]
    );
    const selectedVideoIndex = manualVideoIndex ?? depthVideoIndex;
    const primaryVideo = selectedVideoIndex >= 0 ? activeTopicVideos[selectedVideoIndex] : undefined;
    const hasNextVideo = selectedVideoIndex >= 0 && selectedVideoIndex < activeTopicVideos.length - 1;
    const hasPrevVideo = selectedVideoIndex > 0;
    const activePracticeQuestions = useMemo(
        () => (activeTopic ? practiceByTopic[activeTopic.id] || [] : []),
        [activeTopic, practiceByTopic]
    );

    const mockScore = useMemo(() => {
        return activePracticeQuestions.reduce((score, question, index) => {
            return score + (mockAnswers[index] === question.answer ? 1 : 0);
        }, 0);
    }, [activePracticeQuestions, mockAnswers]);
    const mockPercent = activePracticeQuestions.length
        ? Math.round((mockScore / activePracticeQuestions.length) * 100)
        : 0;

    const applyProgressResult = useCallback(
        (
            modules: CourseModule[],
            completionPercentage: number,
            options?: { keepCurrentTopic?: boolean; jumpToNextIncomplete?: boolean }
        ) => {
            setCourseState((prev) => ({
                ...prev,
                completion_percentage: completionPercentage,
                modules,
            }));

            let nextModule =
                modules.find((module) => module.id === activeModule?.id) ||
                modules.find((module) => module.status === "in_progress") ||
                modules[0];

            let nextTopic = options?.keepCurrentTopic
                ? nextModule?.topics.find((topic) => topic.id === activeTopic?.id)
                : undefined;

            if (!nextTopic && options?.jumpToNextIncomplete) {
                const firstIncompleteUnlocked = modules
                    .filter((module) => module.status !== "locked")
                    .flatMap((module) => module.topics.map((topic) => ({ module, topic })))
                    .find(({ topic }) => !topic.isCompleted);
                if (firstIncompleteUnlocked) {
                    nextModule = firstIncompleteUnlocked.module;
                    nextTopic = firstIncompleteUnlocked.topic;
                }
            }

            if (!nextTopic) {
                nextTopic =
                    nextModule?.topics.find((topic) => topic.id === activeTopic?.id) ||
                    nextModule?.topics.find((topic) => !topic.isCompleted) ||
                    nextModule?.topics[0];
            }

            setActiveModule(nextModule);
            setActiveTopic(nextTopic);
        },
        [activeModule?.id, activeTopic?.id]
    );

    const syncTopicProgress = useCallback(
        async (updates: {
            notesCompleted?: boolean;
            practiceCompleted?: boolean;
            videoProgress?: number;
        }) => {
            if (!activeTopic || isSyncingProgressRef.current) return;

            setActionError(null);
            isSyncingProgressRef.current = true;
            setIsSyncingProgress(true);

            const snapshot = courseState;
            const optimisticPatch = (topic: CourseTopic): CourseTopic => ({
                ...topic,
                notesCompleted: updates.notesCompleted ?? topic.notesCompleted,
                practiceCompleted: updates.practiceCompleted ?? topic.practiceCompleted,
                videoProgress: updates.videoProgress ?? topic.videoProgress,
            });
            setCourseState((prev) => ({
                ...prev,
                modules: prev.modules.map((module) => ({
                    ...module,
                    topics: module.topics.map((topic) =>
                        topic.id === activeTopic.id ? optimisticPatch(topic) : topic
                    ),
                })),
            }));
            setActiveTopic((prev) => (prev ? optimisticPatch(prev) : prev));

            const result = await updateTopicProgress(courseState.id, activeTopic.id, updates);
            isSyncingProgressRef.current = false;
            setIsSyncingProgress(false);

            if (!result.success) {
                setCourseState(snapshot);
                setActiveTopic(
                    snapshot.modules
                        .flatMap((module) => module.topics)
                        .find((topic) => topic.id === activeTopic.id)
                );
                setActionError(result.error);
                showToast("Couldn't save your progress. Please try again.", "error");
                return;
            }

            applyProgressResult(result.modules, result.completionPercentage, {
                keepCurrentTopic: true,
            });
        },
        [activeTopic, applyProgressResult, courseState, showToast]
    );

    const handleMarkComplete = async () => {
        if (!activeTopic || activeTopic.isCompleted || isCompleting) return;

        setActionError(null);
        setIsCompleting(true);
        const result = await markTopicAsComplete(courseState.id, activeTopic.id);
        setIsCompleting(false);

        if (!result.success) {
            setActionError(result.error);
            showToast("Couldn't mark this topic complete.", "error");
            return;
        }

        showToast(
            result.completionPercentage === 100
                ? "Course complete. Your certificate is ready!"
                : "Topic marked complete.",
            "success"
        );
        applyProgressResult(result.modules, result.completionPercentage, {
            jumpToNextIncomplete: true,
        });
    };

    const handleGeneratePractice = async () => {
        if (!activeTopic || isGeneratingPractice) return;
        setPracticeError(null);
        setIsGeneratingPractice(true);
        const result = await generatePracticeQuestions(
            courseState.id,
            activeTopic.id,
            practiceDifficulty
        );
        setIsGeneratingPractice(false);

        if (!result.success) {
            setPracticeError(result.error);
            return;
        }

        setPracticeByTopic((prev) => ({
            ...prev,
            [activeTopic.id]: result.questions,
        }));
        setIsMockStarted(false);
        setIsMockSubmitted(false);
        setMockSecondsLeft(DEFAULT_MOCK_SECONDS);
        setMockAnswers({});
    };

    const handleFetchVideos = async () => {
        if (!activeTopic || isFetchingVideos) return;
        setVideosError(null);
        setIsFetchingVideos(true);
        const result = await fetchTopicVideosOnDemand(courseState.id, activeTopic.id);
        setIsFetchingVideos(false);

        if (!result.success) {
            setVideosError(result.error);
            showToast(result.error, "error");
            return;
        }
        if (result.videos.length === 0) {
            setVideosError("No videos found for this topic. Notes and practice are still available.");
            return;
        }

        setCourseState((prev) => ({
            ...prev,
            modules: prev.modules.map((mod) => ({
                ...mod,
                topics: mod.topics.map((topic) =>
                    topic.id === activeTopic.id
                        ? { ...topic, video_playlist_json: result.videos }
                        : topic
                ),
            })),
        }));
        setActiveTopic((prev) =>
            prev ? { ...prev, video_playlist_json: result.videos } : prev
        );
    };

    const handleGenerateNotes = async () => {
        if (!activeTopic || isGeneratingNotes) return;
        setNotesError(null);
        setIsGeneratingNotes(true);
        const result = await generateTopicNotesOnDemand(courseState.id, activeTopic.id);
        setIsGeneratingNotes(false);

        if (!result.success) {
            setNotesError(result.error);
            showToast(result.error, "error");
            return;
        }

        showToast("Notes generated.", "success");
        setCourseState((prev) => ({
            ...prev,
            modules: prev.modules.map((module) => ({
                ...module,
                topics: module.topics.map((topic) =>
                    topic.id === activeTopic.id ? { ...topic, notes: result.notes } : topic
                ),
            })),
        }));
        setActiveTopic((prev) => (prev ? { ...prev, notes: result.notes } : prev));
        selectTab("read");
    };

    const handleSubmitMock = async () => {
        setIsMockStarted(false);
        setIsMockSubmitted(true);
        if (!activeTopic?.practiceCompleted) {
            await syncTopicProgress({ practiceCompleted: true });
        }
    };

    const handleStartMock = () => {
        if (activePracticeQuestions.length === 0) return;
        setIsMockStarted(true);
        setIsMockSubmitted(false);
        setMockSecondsLeft(DEFAULT_MOCK_SECONDS);
        setMockAnswers({});
    };

    const handleAskAI = async (overrideQuestion?: string) => {
        const q = (overrideQuestion ?? chatQuestion).trim();
        if (!activeTopic || !q || isChatLoading) return;
        const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: q };
        setChatMessages((prev) => [...prev, userMsg]);
        setChatQuestion("");
        setIsChatLoading(true);
        const result = await askTopicQuestion(courseState.id, activeTopic.id, q);
        setIsChatLoading(false);
        if (!result.success) {
            setChatMessages((prev) => [
                ...prev,
                { id: `e-${Date.now()}`, role: "ai", content: `Error: ${result.error}` },
            ]);
        } else {
            setChatMessages((prev) => [
                ...prev,
                { id: `a-${Date.now()}`, role: "ai", content: result.answer },
            ]);
        }
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMessages, isChatLoading]);

    useEffect(() => {
        if (!activeTopic) return;
        setChatQuestion("");
        setChatMessages([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTopic?.id]);

    useEffect(() => {
        if (isChatOpen) chatInputRef.current?.focus();
    }, [isChatOpen]);

    if (!courseState.modules.length) {
        return (
            <div className="p-8 text-center text-muted-foreground">
                Course content is currently generating or unavailable.
            </div>
        );
    }

    const handleSelectModule = (module: CourseModule) => {
        setActiveModule(module);
        setIsSidebarOpen(false);
        if (activeTopic?.module_id !== module.id) {
            setActiveTopic(module.topics[0]);
        }
    };

    const handleSelectTopic = (module: CourseModule, topic: CourseTopic) => {
        setActiveModule(module);
        setActiveTopic(topic);
        setIsSidebarOpen(false);
    };

    return (
        <div className="relative flex h-[calc(100vh-4rem)] w-full overflow-hidden">
            {/* Desktop Sidebar */}
            <aside
                aria-label="Course modules and topics"
                className="hidden h-full w-72 shrink-0 flex-col border-r border-border bg-muted/40 md:flex"
            >
                <CourseSidebar
                    courseState={courseState}
                    activeModule={activeModule}
                    activeTopic={activeTopic}
                    topicButtonRefs={topicButtonRefs}
                    onSelectModule={handleSelectModule}
                    onSelectTopic={handleSelectTopic}
                />
            </aside>

            {/* Mobile Sidebar Overlay */}
            <AnimatePresence>
                {isSidebarOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[55] bg-foreground/40 backdrop-blur-sm md:hidden"
                            onClick={() => setIsSidebarOpen(false)}
                        />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Course Navigator"
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                            className="fixed bottom-0 left-0 top-16 z-[60] flex w-72 flex-col border-r border-border bg-background shadow-2xl md:hidden"
                        >
                            <div className="flex items-center justify-between border-b border-border p-3">
                                <span className="text-sm font-semibold text-foreground">
                                    Course Navigator
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsSidebarOpen(false)}
                                    aria-label="Close course navigator"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <CourseSidebar
                                courseState={courseState}
                                activeModule={activeModule}
                                activeTopic={activeTopic}
                                topicButtonRefs={topicButtonRefs}
                                onSelectModule={handleSelectModule}
                                onSelectTopic={handleSelectTopic}
                            />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Main Study Pane */}
            <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
                <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3 md:px-5">
                    <div className="flex min-w-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(true)}
                            aria-label="Open course navigator"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted md:hidden"
                        >
                            <Menu className="h-4 w-4" />
                        </button>
                        <div className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                            <span className="hidden max-w-[140px] truncate sm:block">
                                {activeModule?.title}
                            </span>
                            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                            <span className="max-w-[180px] truncate font-semibold text-foreground sm:max-w-xs">
                                {activeTopic?.title}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {courseState.completion_percentage === 100 && (
                            <a
                                href={`/api/certificates/${courseState.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hidden items-center gap-1.5 rounded-xl border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success transition-colors hover:bg-success/15 sm:inline-flex"
                            >
                                <Trophy className="h-3.5 w-3.5" />
                                Certificate
                            </a>
                        )}
                        <button
                            type="button"
                            onClick={() => setIsShortcutsOpen(true)}
                            aria-label="Keyboard shortcuts"
                            title="Keyboard Shortcuts (?)"
                            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex"
                        >
                            <Keyboard className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={handleMarkComplete}
                            disabled={!activeTopic || activeTopic.isCompleted || isCompleting}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-semibold transition-colors disabled:opacity-50",
                                activeTopic?.isCompleted
                                    ? "border-success/25 bg-success/10 text-success"
                                    : "border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
                            )}
                        >
                            {isCompleting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Check className="h-3.5 w-3.5" />
                            )}
                            {activeTopic?.isCompleted ? "Completed ✓" : "Mark Complete"}
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-auto p-6 md:p-8">
                    <div className="mx-auto w-full max-w-4xl">
                        {actionError && (
                            <div
                                role="alert"
                                className="mb-4 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                            >
                                {actionError}
                            </div>
                        )}

                        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <h1 className="text-3xl font-medium leading-tight text-foreground sm:text-4xl">
                                    {activeTopic?.title}
                                </h1>
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                    <span
                                        className={cn(
                                            "rounded-md border px-2 py-0.5 text-xs font-medium tabular",
                                            activeTopic?.videoProgress && activeTopic.videoProgress >= 90
                                                ? "border-success/30 bg-success/10 text-success"
                                                : "border-primary/20 bg-accent text-accent-foreground"
                                        )}
                                    >
                                        Video {activeTopic?.videoProgress || 0}%
                                    </span>
                                    <span
                                        className={cn(
                                            "rounded-md border px-2 py-0.5 text-xs font-medium",
                                            activeTopic?.notesCompleted
                                                ? "border-success/30 bg-success/10 text-success"
                                                : "border-border bg-muted text-muted-foreground"
                                        )}
                                    >
                                        Notes {activeTopic?.notesCompleted ? "done" : "pending"}
                                    </span>
                                    <span
                                        className={cn(
                                            "rounded-md border px-2 py-0.5 text-xs font-medium",
                                            activeTopic?.practiceCompleted
                                                ? "border-success/30 bg-success/10 text-success"
                                                : "border-border bg-muted text-muted-foreground"
                                        )}
                                    >
                                        Practice {activeTopic?.practiceCompleted ? "done" : "pending"}
                                    </span>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handlePreviousTopic}
                                    disabled={!canGoPrev}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors active:scale-[0.97] hover:bg-muted hover:text-foreground disabled:opacity-40"
                                >
                                    <ArrowLeft className="h-4 w-4" /> Prev
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNextTopic}
                                    disabled={!canGoNext}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors active:scale-[0.97] hover:bg-muted hover:text-foreground disabled:opacity-40"
                                >
                                    Next <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <Tabs
                            value={activeTab}
                            onValueChange={(value) => selectTab(value as TopicTab)}
                            className="w-full"
                        >
                            <TabsList className="mb-8 grid w-full grid-cols-3">
                                <TabsTrigger value="watch" className="gap-2">
                                    <PlayCircle className="h-4 w-4" /> Watch
                                </TabsTrigger>
                                <TabsTrigger value="read" className="gap-2">
                                    <FileText className="h-4 w-4" /> Read Notes
                                </TabsTrigger>
                                <TabsTrigger value="practice" className="gap-2">
                                    <CheckSquare className="h-4 w-4" /> Practice
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="watch" className="mt-0 outline-none">
                                <WatchPanel
                                    courseName={courseState.course_name}
                                    activeTopic={activeTopic}
                                    primaryVideo={primaryVideo}
                                    videoDepth={videoDepth}
                                    hasPrevVideo={hasPrevVideo}
                                    hasNextVideo={hasNextVideo}
                                    isSyncingProgress={isSyncingProgress}
                                    isFetchingVideos={isFetchingVideos}
                                    isGeneratingNotes={isGeneratingNotes}
                                    videosError={videosError}
                                    onChangeDepth={(depth) => {
                                        setVideoDepth(depth);
                                        setManualVideoIndex(null);
                                    }}
                                    onPrevVideo={() =>
                                        setManualVideoIndex((prev) =>
                                            prev === null ? depthVideoIndex : Math.max(0, prev - 1)
                                        )
                                    }
                                    onNextVideo={() =>
                                        setManualVideoIndex((prev) => {
                                            const current = prev ?? depthVideoIndex;
                                            return Math.min(
                                                activeTopicVideos.length - 1,
                                                current + 1
                                            );
                                        })
                                    }
                                    onMarkVideoUnderstood={() =>
                                        void syncTopicProgress({ videoProgress: 100 })
                                    }
                                    onFetchVideos={() => void handleFetchVideos()}
                                    onGenerateNotes={() => void handleGenerateNotes()}
                                    onOpenTab={selectTab}
                                />
                            </TabsContent>

                            <TabsContent value="read" className="mt-0 outline-none">
                                <NotesPanel
                                    activeTopic={activeTopic}
                                    isGeneratingNotes={isGeneratingNotes}
                                    isSyncingProgress={isSyncingProgress}
                                    notesError={notesError}
                                    onGenerateNotes={() => void handleGenerateNotes()}
                                    onMarkNotesDone={() =>
                                        void syncTopicProgress({ notesCompleted: true })
                                    }
                                />
                            </TabsContent>

                            <TabsContent value="practice" className="mt-0 outline-none">
                                <PracticePanel
                                    activeTopic={activeTopic}
                                    questions={activePracticeQuestions}
                                    practiceDifficulty={practiceDifficulty}
                                    isGeneratingPractice={isGeneratingPractice}
                                    practiceError={practiceError}
                                    isMockStarted={isMockStarted}
                                    isMockSubmitted={isMockSubmitted}
                                    mockSecondsLeft={mockSecondsLeft}
                                    mockAnswers={mockAnswers}
                                    mockScore={mockScore}
                                    mockPercent={mockPercent}
                                    isSyncingProgress={isSyncingProgress}
                                    isCompleting={isCompleting}
                                    onChangeDifficulty={setPracticeDifficulty}
                                    onGeneratePractice={() => void handleGeneratePractice()}
                                    onStartMock={handleStartMock}
                                    onSelectAnswer={(index, option) =>
                                        setMockAnswers((prev) => ({ ...prev, [index]: option }))
                                    }
                                    onSubmitMock={() => void handleSubmitMock()}
                                    onMarkPracticeDone={() =>
                                        void syncTopicProgress({ practiceCompleted: true })
                                    }
                                    onMarkTopicComplete={() => void handleMarkComplete()}
                                />
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            </div>

            <AiTutorDrawer
                isOpen={isChatOpen}
                topicTitle={activeTopic?.title}
                messages={chatMessages}
                question={chatQuestion}
                isLoading={isChatLoading}
                chatInputRef={chatInputRef}
                chatEndRef={chatEndRef}
                onOpen={() => setIsChatOpen(true)}
                onClose={() => setIsChatOpen(false)}
                onChangeQuestion={setChatQuestion}
                onAsk={(override) => void handleAskAI(override)}
            />

            <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
        </div>
    );
}
