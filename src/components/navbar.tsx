"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/courses/create", label: "New course", icon: BookOpen, authRequired: true },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, authRequired: true },
  { href: "/profile", label: "Profile", icon: UserCircle2, authRequired: true },
  { href: "/verify", label: "Verify", icon: ShieldCheck, authRequired: false },
];

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className
      )}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.5 3.25C2.5 2.83579 2.83579 2.5 3.25 2.5H6.25C7.2165 2.5 8 3.2835 8 4.25V13.25C8 12.6977 7.55228 12.25 7 12.25H3.25C2.83579 12.25 2.5 11.9142 2.5 11.5V3.25Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 3.25C13.5 2.83579 13.1642 2.5 12.75 2.5H9.75C8.7835 2.5 8 3.2835 8 4.25V13.25C8 12.6977 8.44772 12.25 9 12.25H12.75C13.1642 12.25 13.5 11.9142 13.5 11.5V3.25Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function Navbar({ user }: { user: User | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const visibleLinks = navLinks.filter((link) => !link.authRequired || user);
  const mobileLinks = user
    ? visibleLinks
    : [
        { href: "/", label: "Home", icon: Home, authRequired: false },
        { href: "/courses/create", label: "New course", icon: BookOpen, authRequired: false },
        { href: "/verify", label: "Verify certificate", icon: ShieldCheck, authRequired: false },
      ];

  const initials =
    (user?.user_metadata?.full_name as string)?.[0]?.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "S";
  const displayName = (user?.user_metadata?.full_name as string) || user?.email || "Student";

  const closeMobileMenu = () => {
    setMobileOpen(false);
    requestAnimationFrame(() => {
      menuButtonRef.current?.focus();
    });
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;

    const focusableSelector =
      "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";
    const initialFocusable = drawerRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
    initialFocusable?.[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const allFocusable = drawerRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
      if (!allFocusable || allFocusable.length === 0) return;
      const first = allFocusable[0];
      const last = allFocusable[allFocusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="app-shell flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
          >
            <BrandMark />
            <span className="font-serif text-lg font-medium tracking-tight text-foreground">
              Campus AI
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {visibleLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground",
                    isActive && "bg-accent text-accent-foreground font-semibold"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm font-medium transition-colors hover:border-primary/40"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">
                    {initials}
                  </span>
                  <span className="max-w-32 truncate">{displayName}</span>
                </Link>
                <form action={logout}>
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    aria-label="Sign out"
                    className="h-9 w-9 text-muted-foreground hover:text-foreground"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            ) : pathname !== "/auth" ? (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/auth?mode=login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/auth?mode=signup">Get started</Link>
                </Button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <ThemeToggle />
            <Button
              ref={menuButtonRef}
              variant="outline"
              size="icon"
              className="h-9 w-9"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[60] bg-foreground/35 backdrop-blur-sm md:hidden"
              onClick={closeMobileMenu}
            />
            <motion.div
              id="mobile-navigation-drawer"
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
              className="fixed right-0 top-0 z-[70] flex h-full w-72 max-w-[85vw] flex-col border-l border-border bg-background shadow-2xl md:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-5">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <BrandMark className="h-7 w-7" />
                  <span className="font-serif text-base font-medium tracking-tight text-foreground">
                    Campus AI
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={closeMobileMenu}
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <nav aria-label="Mobile navigation" className="flex-1 space-y-1 p-3">
                {mobileLinks.map((link) => {
                  const isActive =
                    pathname === link.href ||
                    (link.href !== "/" && pathname.startsWith(`${link.href}/`));
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                        isActive && "bg-accent font-semibold text-accent-foreground"
                      )}
                    >
                      <link.icon className="h-4 w-4" />
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-border p-4">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{displayName}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <form action={logout}>
                      <Button type="submit" variant="outline" className="w-full justify-center">
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </Button>
                    </form>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <Button asChild variant="outline" className="w-full justify-center">
                      <Link href="/auth?mode=login">Log in</Link>
                    </Button>
                    <Button asChild className="w-full justify-center">
                      <Link href="/auth?mode=signup">Get started</Link>
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
