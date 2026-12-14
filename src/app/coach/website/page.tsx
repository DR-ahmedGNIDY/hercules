import { Globe } from "lucide-react";
import { requireCoachArea } from "@/lib/auth/session";
import { canAccessBranding } from "@/lib/permissions/team";
import { getPrimaryCoachId } from "@/lib/services/coach-account";
import { getSiteContent } from "@/lib/services/site-content";
import { BRAND } from "@/config/brand";
import { EmptyState } from "@/components/dashboard/empty-state";
import { WebsiteView } from "./website-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "التحكم في الويب سايت" };

export default async function CoachWebsitePage() {
  const ctx = await requireCoachArea(canAccessBranding);
  const primary = await getPrimaryCoachId();
  if (primary && primary !== ctx.coachId) {
    return (
      <EmptyState
        icon={Globe}
        title="التحكم في الموقع متاح لمدرب الموقع فقط"
        description="الموقع العام مربوط بحساب المدرب الأساسي."
      />
    );
  }

  const content = await getSiteContent();
  return <WebsiteView content={content} defaultBanner={BRAND.images.portrait} />;
}
