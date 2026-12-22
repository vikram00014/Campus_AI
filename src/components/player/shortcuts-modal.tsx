"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const SHORTCUTS = [
    { key: "←", desc: "Previous topic" },
    { key: "→", desc: "Next topic" },
    { key: "?", desc: "Open shortcuts" },
    { key: "Esc", desc: "Close overlays" },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="shortcuts-modal-title"
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        onClick={(event) => event.stopPropagation()}
                        className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl"
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <h3
                                id="shortcuts-modal-title"
                                className="flex items-center gap-2 text-lg font-bold text-foreground"
                            >
                                <Keyboard className="h-5 w-5 text-primary" /> Keyboard Shortcuts
                            </h3>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close shortcuts dialog"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="divide-y divide-border">
                            {SHORTCUTS.map(({ key, desc }) => (
                                <div key={key} className="flex items-center justify-between py-2.5">
                                    <span className="text-sm text-muted-foreground">{desc}</span>
                                    <kbd className="rounded-md border border-border bg-muted px-2 py-1 font-mono text-xs font-semibold text-foreground">
                                        {key}
                                    </kbd>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
