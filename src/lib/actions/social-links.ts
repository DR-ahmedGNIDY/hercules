"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCoachCtx } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";
import { updateSocialLinks } from "@/lib/services/social-links";
import type { SocialLinks } from "@/lib/social";

const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "الرابط لازم يبدأ بـ https://");

const socialSchema = z.object({
  facebook: link,
  instagram: link,
  youtube: link,
  tiktok: link,
});

/** The coach edits the site's social links (not subscription-gated, like branding). */
export async function updateSocialLinksAction(input: SocialLinks): Promise<ActionResult<SocialLinks>> {
  return runAction(async () => {
    await getCoachCtx();
    const parsed = socialSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", "VALIDATION");
    const res = await updateSocialLinks(parsed.data);
    revalidatePath("/", "layout");
    return ok(res);
  });
}
