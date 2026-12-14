import { requireCoachArea } from "@/lib/auth/session";
import { auth } from "@/lib/auth";
import { getSocialLinks } from "@/lib/services/social-links";
import { CoachSettingsView } from "./settings-view";

export const dynamic = "force-dynamic";

export default async function CoachSettingsPage() {
  await requireCoachArea();
  const session = await auth();
  // Social links are the coach's own; team members don't see or edit them.
  const socialLinks = session?.user.role === "coach" ? await getSocialLinks() : null;
  return <CoachSettingsView socialLinks={socialLinks} />;
}
