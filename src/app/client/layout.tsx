import type { Metadata } from "next";
import { headers } from "next/headers";
import { requireRole } from "@/lib/auth/session";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { listNotifications, countUnread } from "@/lib/services/notifications";
import { getEffectiveBrandForClient, DEFAULT_BRAND } from "@/lib/services/brand-settings";
import { hasBrandingAccessForClient } from "@/lib/services/feature-access";
import { BrandProvider } from "@/components/providers/brand-provider";
import type { NotificationItem } from "@/components/dashboard/notifications-menu";
import { getSignupState } from "@/lib/services/client-signup";
import { PendingActivation } from "@/components/client/pending-activation";
import { getMyIntake } from "@/lib/services/intake";
import { IntakeForm } from "@/components/intake/intake-form";

/** Sending the questionnaire can prepare the nutrition plan after the response. */
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  const session = await requireRole("client");
  const hasAccess = await hasBrandingAccessForClient(session.user.id);
  if (!hasAccess) return {};
  const brand = await getEffectiveBrandForClient(session.user.id);
  return { icons: { icon: brand.favicon ?? "/icon.png" } };
}

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireRole("client");

  // Self-registered and not yet activated: show the payment / waiting screen
  // instead of the app, on every /client route.
  const signup = await getSignupState(session.user.id);
  // The questionnaire comes first, right after sign-up.
  if (signup?.needsIntake) {
    const draft = await getMyIntake(session.user.id);
    return <IntakeForm name={signup.name} initialAnswers={draft?.answers ?? {}} initialStep={draft?.step ?? 0} />;
  }
  if (signup?.pending) {
    const inApp = ((await headers()).get("user-agent") ?? "").includes("HerculesApp/");
    return <PendingActivation name={signup.name} phone={signup.phone} pkg={signup.package} inApp={inApp} />;
  }

  const [raw, unread, hasAccess] = await Promise.all([
    listNotifications(session.user.id, 20),
    countUnread(session.user.id),
    hasBrandingAccessForClient(session.user.id),
  ]);
  const brand = hasAccess
    ? await getEffectiveBrandForClient(session.user.id)
    : { ...DEFAULT_BRAND };
  const notifications: NotificationItem[] = raw.map((n) => ({
    id: String(n._id),
    type: n.type,
    titleAr: n.titleAr,
    titleEn: n.titleEn,
    link: n.link,
    read: n.read,
    createdAt: String(n.createdAt),
  }));
  return (
    <BrandProvider initialBrand={brand}>
      <DashboardShell
        role="client"
        name={session.user.name ?? session.user.username}
        status={session.user.status}
        notifications={notifications}
        unread={unread}
      >
        {children}
      </DashboardShell>
    </BrandProvider>
  );
}
