import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";
import { auth } from "@/lib/auth";
import { DeleteAccountView } from "./delete-account-view";

export const metadata: Metadata = {
  title: "Delete your account — HERCULES – Coaching",
  description: "Permanently delete your HERCULES – Coaching account and all of its data.",
};

export const dynamic = "force-dynamic";

/** Public on purpose: Google Play requires a way to delete an account without the app. */
export default async function DeleteAccountPage() {
  const session = await auth();
  const viewer = !session?.user ? "guest" : session.user.role === "client" ? "client" : "staff";
  return (
    <LegalShell>
      <DeleteAccountView viewer={viewer} name={session?.user?.name ?? ""} />
    </LegalShell>
  );
}
