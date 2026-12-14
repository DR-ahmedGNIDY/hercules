import { requireCoachArea } from "@/lib/auth/session";
import { canAccessRecovery } from "@/lib/permissions/team";
import { getCoachProgressByClient } from "@/lib/services/progress";
import { PhotosView } from "./photos-view";

export const dynamic = "force-dynamic";

export default async function ProgressPhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const ctx = await requireCoachArea(canAccessRecovery);
  const [groups, sp] = await Promise.all([getCoachProgressByClient(ctx.coachId), searchParams]);
  return <PhotosView groups={groups} initialClient={sp.client} />;
}
