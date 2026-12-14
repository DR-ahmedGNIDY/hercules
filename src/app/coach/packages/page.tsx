import { requireCoachArea } from "@/lib/auth/session";
import { canManageSubscriptions } from "@/lib/permissions/team";
import { coachCanWrite } from "@/lib/permissions";
import { ensureDefaultPackages, listPackages } from "@/lib/services/coaching-packages";
import { getPrimaryCoachId } from "@/lib/services/coach-account";
import { getPricingText } from "@/lib/services/site-content";
import { PackagesView } from "./packages-view";

export const dynamic = "force-dynamic";

export default async function CoachPackagesPage() {
  const ctx = await requireCoachArea(canManageSubscriptions);
  await ensureDefaultPackages(ctx.coachId);
  const [packages, primary] = await Promise.all([listPackages(ctx.coachId), getPrimaryCoachId()]);
  // Only the site owner's packages appear on the public site, so only they edit its section text.
  const siteText = !primary || primary === ctx.coachId ? await getPricingText() : null;
  return <PackagesView packages={packages} siteText={siteText} canWrite={coachCanWrite(ctx.status)} />;
}
