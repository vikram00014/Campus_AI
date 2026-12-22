"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/navbar";

export default function Footer() {
  const pathname = usePathname();
  const isCoursePlayer =
    pathname.startsWith("/courses/") && pathname !== "/courses/create";

  if (isCoursePlayer) {
    return null;
  }

  return (
    <footer className="relative z-10 border-t border-border bg-background">
      <div className="app-shell flex flex-col items-start justify-between gap-6 py-8 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <BrandMark className="h-7 w-7" />
          <div>
            <p className="font-serif text-base font-medium leading-none text-foreground">
              Campus AI
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Structured university learning from your own syllabus.
            </p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
        >
          <Link href="/courses/create" className="transition-colors hover:text-foreground">
            New course
          </Link>
          <Link href="/dashboard" className="transition-colors hover:text-foreground">
            Dashboard
          </Link>
          <Link href="/verify" className="transition-colors hover:text-foreground">
            Verify certificate
          </Link>
          <Link href="/auth" className="transition-colors hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
