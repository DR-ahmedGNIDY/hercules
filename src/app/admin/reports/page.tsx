import { requireRole } from "@/lib/auth/session";
import { listReports } from "@/lib/services/message-safety";
import { ReportsView, type ReportItem } from "./reports-view";

export const dynamic = "force-dynamic";

const nameOf = (u: unknown) => (u as { name?: string } | null)?.name ?? "—";

export default async function AdminReportsPage() {
  await requireRole("super_admin");
  const reports: ReportItem[] = (await listReports()).map((r) => ({
    id: String(r._id),
    coach: nameOf(r.coach),
    client: nameOf(r.client),
    reporterRole: r.reporterRole,
    reason: r.reason,
    details: r.details,
    messages: r.messages.map((m) => ({ senderRole: m.senderRole, text: m.text, images: m.images, at: String(m.at) })),
    resolved: !!r.resolvedAt,
    createdAt: String(r.createdAt),
  }));
  return <ReportsView reports={reports} />;
}
