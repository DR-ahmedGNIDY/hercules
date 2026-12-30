import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";
import { PrivacyView } from "./privacy-view";

export const metadata: Metadata = {
  title: "Privacy policy — HERCULES – Coaching",
  description: "What HERCULES – Coaching collects, why, who sees it, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalShell>
      <PrivacyView />
    </LegalShell>
  );
}
