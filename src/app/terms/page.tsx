import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";
import { TermsView } from "./terms-view";

export const metadata: Metadata = {
  title: "Terms of use — HERCULES – Coaching",
  description: "The rules for using HERCULES – Coaching and its messages.",
};

export default function TermsPage() {
  return (
    <LegalShell>
      <TermsView />
    </LegalShell>
  );
}
