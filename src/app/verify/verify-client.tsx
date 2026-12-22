"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isValidVerificationId, normalizeVerificationId } from "@/lib/validation";

export function VerifyClient({
  initialValue = "",
  compact = false,
}: {
  initialValue?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [verificationId, setVerificationId] = useState(initialValue);
  const [touched, setTouched] = useState(false);

  const normalized = normalizeVerificationId(verificationId);
  const hasValue = normalized.length > 0;
  const isValidFormat = isValidVerificationId(normalized);
  const showError = touched && hasValue && !isValidFormat;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!hasValue || !isValidFormat) return;
    router.push(`/verify/${encodeURIComponent(normalized)}`);
  };

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
        <label htmlFor="retry-verification-id" className="block text-sm font-medium text-foreground">
          Check another verification ID
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="retry-verification-id"
              name="verificationId"
              value={verificationId}
              onChange={(event) => setVerificationId(event.target.value)}
              onBlur={() => setTouched(true)}
              autoComplete="off"
              spellCheck={false}
              placeholder="CAI-AB12CD34"
              aria-invalid={showError}
              aria-describedby={showError ? "retry-verification-error" : undefined}
              className={cn(
                "input-field pl-10 font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal",
                showError && "border-destructive"
              )}
            />
          </div>
          <Button type="submit" disabled={!hasValue} className="shrink-0">
            Verify
          </Button>
        </div>
        {showError && (
          <p id="retry-verification-error" role="alert" className="text-xs font-medium text-destructive">
            Use the format printed on the certificate, such as CAI-AB12CD34.
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-5 py-12 sm:py-16">
      <section className="w-full max-w-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-medium text-foreground sm:text-4xl">
            Verify a certificate
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Enter the registry ID printed on a Campus AI certificate to confirm the learner, course,
            and issue date.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="surface-card p-6">
          <label htmlFor="verificationId" className="block text-sm font-medium text-foreground">
            Verification ID
          </label>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="verificationId"
              name="verificationId"
              value={verificationId}
              onChange={(event) => setVerificationId(event.target.value)}
              onBlur={() => setTouched(true)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder="CAI-AB12CD34"
              aria-invalid={showError}
              aria-describedby={showError ? "verification-id-error" : "verification-id-hint"}
              className={cn(
                "input-field h-11 pl-10 font-mono text-base uppercase tracking-wider placeholder:font-sans placeholder:text-sm placeholder:normal-case placeholder:tracking-normal",
                showError && "border-destructive"
              )}
            />
          </div>
          {showError ? (
            <p
              id="verification-id-error"
              role="alert"
              className="mt-2 text-sm font-medium text-destructive"
            >
              Use the format printed on the certificate, for example CAI-AB12CD34.
            </p>
          ) : (
            <p id="verification-id-hint" className="mt-2 text-xs text-muted-foreground">
              Starts with CAI- followed by the alphanumeric code on the PDF.
            </p>
          )}
          <Button type="submit" disabled={!hasValue} className="mt-5 w-full" size="lg">
            Verify certificate
          </Button>
        </form>

        <ol className="mt-8 grid divide-y divide-border border-t border-border text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            ["01", "Enter ID"],
            ["02", "Registry lookup"],
            ["03", "View official record"],
          ].map(([step, label]) => (
            <li key={step} className="py-3.5 sm:px-4 sm:first:pl-0 sm:last:pr-0">
              <span className="font-mono text-xs text-primary">{step}</span>
              <p className="mt-1 font-medium text-foreground">{label}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
