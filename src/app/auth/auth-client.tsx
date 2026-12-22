"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  LayoutDashboard,
  Loader2,
  LogOut,
} from "lucide-react";
import { login, logout, signup } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { EditorialArtworkFrame } from "@/components/landing-previews";
import { cn, getErrorMessage } from "@/lib/utils";
import { getSafeRedirectPath } from "@/lib/validation";

interface AuthClientProps {
  initialMode: "login" | "signup";
  nextPath: string | null;
  initialUser: { email?: string; name?: string } | null;
}

function getNextPathLabel(nextPath: string | null): string | null {
  if (!nextPath) return null;
  if (nextPath.startsWith("/courses/create")) return "create a new course";
  if (nextPath.startsWith("/dashboard")) return "open your dashboard";
  if (nextPath.startsWith("/profile")) return "view your profile";
  if (nextPath.startsWith("/courses/")) return "continue your course";
  return "continue";
}

export function AuthClient({ initialMode, nextPath, initialUser }: AuthClientProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const redirectReason = getNextPathLabel(nextPath);
  const destination = getSafeRedirectPath(nextPath, "/dashboard");

  async function handleAuth(formData: FormData) {
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      if (mode === "signup" && name.trim()) {
        formData.set("name", name.trim());
      }
      const result = mode === "login" ? await login(formData) : await signup(formData);

      if (result?.error) {
        setErrorMsg(result.error);
        setLoading(false);
        return;
      }

      if (result?.needsConfirmation) {
        setSuccessMsg(
          result.message || "Account created. Check your inbox to confirm your email address."
        );
        setLoading(false);
        return;
      }

      window.location.href = destination;
    } catch (error) {
      setErrorMsg(getErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 items-center py-10 sm:py-14">
      <div className="app-shell grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16">
        {/* Editorial left panel on desktop */}
        <div className="hidden space-y-6 lg:block">
          <div className="max-w-md">
            <p className="font-serif text-4xl font-medium leading-[1.1] tracking-tight text-foreground">
              One calm workspace from first lecture to final exam.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Keep every syllabus, curated video, revision sheet, and practice test organized under
              your account.
            </p>
          </div>
          <EditorialArtworkFrame />
        </div>

        {/* Focused auth form */}
        <section className="mx-auto w-full max-w-[440px] lg:mx-0">
          <div className="mb-6">
            <h1 className="text-3xl font-medium text-foreground">
              {initialUser
                ? "You are signed in"
                : mode === "login"
                  ? "Welcome back"
                  : "Create your account"}
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {initialUser
                ? "Continue to your study workspace or sign out below."
                : mode === "login"
                  ? "Sign in to pick up where you left off."
                  : "Set up an account to turn your syllabus into a structured course."}
            </p>
          </div>

          {!initialUser && redirectReason && (
            <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-primary/25 bg-accent px-3.5 py-2.5 text-xs font-medium text-accent-foreground">
              <Info className="h-4 w-4 shrink-0 text-primary" />
              <span>Sign in or create an account to {redirectReason}.</span>
            </div>
          )}

          {initialUser ? (
            <div className="surface-card space-y-5 p-6">
              <div className="flex items-center gap-3.5 rounded-lg border border-border bg-muted/50 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                  {initialUser.name?.[0]?.toUpperCase() || "S"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{initialUser.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{initialUser.email}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <Button asChild className="w-full" size="lg">
                  <Link href={destination}>
                    <LayoutDashboard className="h-4 w-4" />
                    Open dashboard
                  </Link>
                </Button>
                <form action={logout}>
                  <Button type="submit" variant="outline" className="w-full">
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </form>
              </div>
            </div>
          ) : (
            <div className="surface-card p-6">
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-6 grid grid-cols-2 rounded-lg border border-border bg-muted/80 p-1"
              >
                {(["login", "signup"] as const).map((item) => {
                  const selected = mode === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setMode(item);
                        setErrorMsg("");
                        setSuccessMsg("");
                      }}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected && "bg-card font-semibold text-foreground shadow-xs"
                      )}
                    >
                      {item === "login" ? "Log in" : "Sign up"}
                    </button>
                  );
                })}
              </div>

              {successMsg ? (
                <div className="space-y-4 py-2 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold">Check your email</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{successMsg}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setMode("login");
                      setSuccessMsg("");
                    }}
                  >
                    Return to log in
                  </Button>
                </div>
              ) : (
                <form action={handleAuth} className="space-y-4">
                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-name" className="block text-sm font-medium">
                        Full name
                      </label>
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        required={mode === "signup"}
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Alex Rivera"
                        className="input-field"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="block text-sm font-medium">
                      Email address
                    </label>
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="student@university.edu"
                      className={cn("input-field", errorMsg && "border-destructive")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-password" className="block text-sm font-medium">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        aria-describedby={mode === "signup" ? "password-hint" : undefined}
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder={
                          mode === "signup" ? "Create a password" : "Enter your password"
                        }
                        className={cn("input-field pr-11", errorMsg && "border-destructive")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {mode === "signup" && (
                      <p id="password-hint" className="text-xs text-muted-foreground">
                        Use at least 6 characters.
                      </p>
                    )}
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {mode === "login" ? "Signing in..." : "Creating account..."}
                      </>
                    ) : mode === "login" ? (
                      "Sign in"
                    ) : (
                      "Create account"
                    )}
                  </Button>
                </form>
              )}
            </div>
          )}

          <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
            Your courses, study notes, and progress stay private to your account.
          </p>
        </section>
      </div>
    </div>
  );
}
