import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/validation";
import { AuthClient } from "./auth-client";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}): Promise<Metadata> {
  const resolved = await searchParams;
  return {
    title: resolved.mode === "signup" ? "Create Account" : "Sign In",
    description: "Sign in or create an account to generate structured courses from your syllabus.",
  };
}

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string }>;
}) {
  const resolved = await searchParams;
  const initialMode = resolved.mode === "signup" ? "signup" : "login";
  const nextPath = resolved.next ? getSafeRedirectPath(resolved.next, "/dashboard") : null;

  let currentUser: { email?: string; name?: string } | null = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      currentUser = {
        email: user.email,
        name:
          (user.user_metadata?.full_name as string) ||
          user.email?.split("@")[0] ||
          "Student",
      };
    }
  } catch {
    currentUser = null;
  }

  return (
    <AuthClient
      initialMode={initialMode}
      nextPath={nextPath}
      initialUser={currentUser}
    />
  );
}
