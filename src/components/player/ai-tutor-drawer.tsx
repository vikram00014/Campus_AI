"use client";

import type { FormEvent, KeyboardEvent, RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, MessageCircle, Send, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export interface ChatMessage {
    id: string;
    role: "user" | "ai";
    content: string;
}

interface AiTutorDrawerProps {
    isOpen: boolean;
    topicTitle?: string;
    messages: ChatMessage[];
    question: string;
    isLoading: boolean;
    chatInputRef: RefObject<HTMLInputElement | null>;
    chatEndRef: RefObject<HTMLDivElement | null>;
    onOpen: () => void;
    onClose: () => void;
    onChangeQuestion: (value: string) => void;
    onAsk: (overrideQuestion?: string) => void;
}

const QUICK_PROMPTS = [
    "Explain this topic simply",
    "Give me 3 MCQs",
    "Summarize the key points",
    "Create a revision plan",
];

export function AiTutorDrawer({
    isOpen,
    topicTitle,
    messages,
    question,
    isLoading,
    chatInputRef,
    chatEndRef,
    onOpen,
    onClose,
    onChangeQuestion,
    onAsk,
}: AiTutorDrawerProps) {
    const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onAsk();
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
            }
            event.preventDefault();
            onAsk();
        }
    };

    const aiReplyCount = messages.filter((m) => m.role === "ai").length;

    return (
        <>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ai-chat-title"
                        initial={{ opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        style={{ transformOrigin: "bottom right" }}
                        className="fixed inset-x-4 bottom-4 z-50 flex max-h-[calc(100vh-120px)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-floating sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]"
                    >
                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between border-b border-border bg-primary/5 px-4 py-3.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                    <Brain className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <h2 id="ai-chat-title" className="text-sm font-bold leading-none text-foreground">
                                        AI Tutor
                                    </h2>
                                    <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-muted-foreground">
                                        {topicTitle}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close AI Tutor"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Suggested prompts */}
                        {messages.length === 0 && !isLoading && (
                            <div className="shrink-0 px-4 pb-2 pt-4">
                                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                    Quick questions
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {QUICK_PROMPTS.map((prompt) => (
                                        <button
                                            key={prompt}
                                            type="button"
                                            onClick={() => onAsk(prompt)}
                                            disabled={isLoading}
                                            className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-medium text-primary transition-transform hover:scale-[1.03] hover:bg-primary/15"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Messages */}
                        <div
                            className="min-h-[140px] flex-1 space-y-3 overflow-y-auto bg-muted/50 px-4 py-3"
                            role="log"
                            aria-live="polite"
                            aria-label={`AI tutor conversation about ${topicTitle ?? "this topic"}`}
                        >
                            {messages.length === 0 && !isLoading && (
                                <div className="py-8 text-center">
                                    <MessageCircle className="mx-auto mb-2 h-9 w-9 text-primary/25" />
                                    <p className="text-sm text-muted-foreground">
                                        Ask anything about this topic.
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Answers are grounded in your notes and academic sources.
                                    </p>
                                </div>
                            )}

                            {messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex gap-2.5 ${
                                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                                    }`}
                                >
                                    {msg.role === "ai" && (
                                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                            <Brain className="h-3 w-3" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[82%] px-3.5 py-2.5 text-sm leading-relaxed ${
                                            msg.role === "user"
                                                ? "chat-bubble-user animate-chat-right"
                                                : "chat-bubble-ai animate-chat-left"
                                        }`}
                                    >
                                        {msg.role === "ai" ? (
                                            <div className="prose-chat">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                    {msg.content}
                                                </ReactMarkdown>
                                            </div>
                                        ) : (
                                            <span className="font-medium text-primary-foreground">
                                                {msg.content}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {isLoading && (
                                <div className="flex gap-2.5">
                                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                        <Brain className="h-3 w-3" />
                                    </div>
                                    <div className="chat-bubble-ai flex items-center gap-1 px-4 py-3">
                                        <span className="typing-dot" />
                                        <span className="typing-dot" />
                                        <span className="typing-dot" />
                                    </div>
                                </div>
                            )}

                            <div ref={chatEndRef} />
                        </div>

                        {/* Input */}
                        <form
                            onSubmit={handleFormSubmit}
                            className="flex shrink-0 gap-2 border-t border-border bg-card p-3"
                        >
                            <label htmlFor="ai-chat-input" className="sr-only">
                                Ask a question about {topicTitle}
                            </label>
                            <input
                                id="ai-chat-input"
                                name="question"
                                ref={chatInputRef}
                                value={question}
                                onChange={(event) => onChangeQuestion(event.target.value)}
                                onKeyDown={handleInputKeyDown}
                                placeholder="Ask about this topic…"
                                disabled={isLoading}
                                className="flex-1 rounded-xl border border-border bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-50"
                            />
                            <button
                                type="submit"
                                disabled={!question.trim() || isLoading}
                                aria-label="Send message"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Send className="h-4 w-4" />
                            </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            {!isOpen && (
                <motion.button
                    type="button"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    onClick={onOpen}
                    className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-floating transition-transform duration-150 active:scale-[0.97]"
                    aria-label="Ask AI Tutor about this topic"
                    aria-haspopup="dialog"
                    aria-expanded={false}
                >
                    <MessageCircle className="h-5 w-5" />
                    <span className="hidden text-sm font-semibold sm:block">Ask tutor</span>
                    {aiReplyCount > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-warning text-[10px] font-bold text-warning-foreground">
                            {aiReplyCount}
                        </span>
                    )}
                </motion.button>
            )}
        </>
    );
}
