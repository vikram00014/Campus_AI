import type { Metadata } from "next";
import { VerifyClient } from "./verify-client";

export const metadata: Metadata = {
  title: "Verify Certificate",
  description:
    "Look up a CAMPUS AI certificate verification ID to confirm the learner, course, and issue date.",
};

export default function VerifyPage() {
  return <VerifyClient />;
}
