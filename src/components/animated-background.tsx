"use client";

export default function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-50 overflow-hidden"
    >
      {/* Subtle architectural paper grid */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            "radial-gradient(hsl(var(--foreground) / 0.14) 0.75px, transparent 0.75px)",
          backgroundSize: "28px 28px",
          maskImage: "linear-gradient(to bottom, black 0%, transparent 65%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 65%)",
        }}
      />
    </div>
  );
}
