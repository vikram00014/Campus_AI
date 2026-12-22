import type { Metadata } from "next";
import Link from "next/link";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { ArrowLeft, CheckCircle2, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { isValidVerificationId, normalizeVerificationId } from "@/lib/validation";
import { VerifyClient } from "../verify-client";

interface VerificationRow {
  verification_id: string;
  created_at: string;
  course_id: string;
  user_id: string;
}

interface CourseRow {
  id: string;
  course_name: string;
}

interface AuthUser {
  email?: string;
  user_metadata?: {
    full_name?: string;
  };
}

function maskEmail(email?: string): string {
  if (!email || !email.includes("@")) return "Unavailable";
  const [name] = email.split("@");
  const masked =
    name.length <= 2 ? `${name[0] || "*"}*` : `${name[0]}***${name[name.length - 1]}`;
  return `${masked}@***`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ verificationId: string }>;
}): Promise<Metadata> {
  const { verificationId } = await params;
  const normalized = normalizeVerificationId(decodeURIComponent(verificationId));
  return {
    title: `Verify ${normalized}`,
  };
}

export default async function VerifyCertificateResultPage({
  params,
}: {
  params: Promise<{ verificationId: string }>;
}) {
  const { verificationId } = await params;
  const normalizedVerificationId = normalizeVerificationId(decodeURIComponent(verificationId));
  const formatValid = isValidVerificationId(normalizedVerificationId);

  let certificate: VerificationRow | null = null;
  let courseName = "Unavailable";
  let studentName = "Verified Learner";
  let studentEmail = "Unavailable";

  if (formatValid) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceRoleKey) {
      const admin = createAdminClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data: certRow } = await admin
        .from("certificates")
        .select("verification_id, created_at, course_id, user_id")
        .eq("verification_id", normalizedVerificationId)
        .maybeSingle();

      certificate = (certRow as VerificationRow | null) || null;

      if (certificate) {
        const { data: course } = await admin
          .from("courses")
          .select("id, course_name")
          .eq("id", certificate.course_id)
          .maybeSingle();
        if (course) courseName = (course as CourseRow).course_name;

        const { data: userData } = await admin.auth.admin.getUserById(certificate.user_id);
        const authUser = userData?.user as AuthUser | undefined;
        studentName = authUser?.user_metadata?.full_name || studentName;
        studentEmail = maskEmail(authUser?.email);
      }
    } else {
      const publicClient = await createClient();
      const { data: certRow } = await publicClient
        .from("certificates")
        .select("verification_id, created_at, course_id, user_id")
        .eq("verification_id", normalizedVerificationId)
        .maybeSingle();
      certificate = (certRow as VerificationRow | null) || null;
    }
  }

  const isValid = Boolean(certificate);

  return (
    <div className="flex flex-1 items-center justify-center px-5 py-12">
      <section className="w-full max-w-2xl">
        <div className="surface-card overflow-hidden">
          <div
            className={`h-1 w-full ${isValid ? "bg-success" : "bg-warning"}`}
            aria-hidden="true"
          />
          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  isValid ? "bg-success/10 text-success" : "bg-warning/15 text-warning"
                }`}
              >
                {isValid ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <ShieldAlert className="h-6 w-6" />
                )}
              </div>
              <div>
                <p
                  className={`text-sm font-semibold ${
                    isValid ? "text-success" : "text-warning"
                  }`}
                >
                  {isValid
                    ? "Verified certificate"
                    : formatValid
                      ? "No record found"
                      : "Invalid ID format"}
                </p>
                <h1 className="mt-1 text-2xl font-medium text-foreground sm:text-3xl">
                  {isValid
                    ? "This Campus AI certificate is authentic."
                    : formatValid
                      ? "No certificate matches this verification ID."
                      : "This ID does not match the Campus AI format."}
                </h1>
                <p className="mt-2 font-mono text-sm text-muted-foreground">
                  {normalizedVerificationId}
                </p>
              </div>
            </div>

            {isValid ? (
              <dl className="mt-8 divide-y divide-border rounded-lg border border-border">
                <ResultRow label="Student" value={studentName} />
                <ResultRow label="Email" value={studentEmail} />
                <ResultRow label="Course" value={courseName} />
                <ResultRow
                  label="Issue date"
                  value={new Date(
                    certificate?.created_at || new Date().toISOString()
                  ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                />
                <ResultRow label="Verification ID" value={normalizedVerificationId} mono />
              </dl>
            ) : (
              <div className="mt-8 space-y-6">
                <p className="rounded-lg border border-border bg-muted/50 p-4 text-sm leading-6 text-muted-foreground">
                  {formatValid
                    ? "We could not find an issued certificate with this ID. Check the characters at the bottom-left of the PDF and search again below."
                    : "Campus AI verification IDs start with CAI- followed by an alphanumeric code (for example, CAI-AB12CD34)."}
                </p>
                <VerifyClient initialValue="" compact />
              </div>
            )}

            <div className="mt-8">
              <Button asChild variant="outline">
                <Link href="/verify">
                  <ArrowLeft className="h-4 w-4" />
                  Back to verification
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ResultRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid gap-1 px-4 py-3.5 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono text-sm font-medium text-foreground" : "text-sm font-medium text-foreground"}>
        {value}
      </dd>
    </div>
  );
}
