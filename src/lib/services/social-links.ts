import { connectToDatabase } from "@/lib/db";
import { Settings } from "@/models";

import { SOCIAL_KEYS, EMPTY_SOCIAL_LINKS as EMPTY, type SocialLinks } from "@/lib/social";

export { SOCIAL_KEYS, type SocialLinks };

/** Stored on the single global Settings document; empty strings mean "hidden". */
export async function getSocialLinks(): Promise<SocialLinks> {
  try {
    await connectToDatabase();
    const doc = await Settings.findOne({ key: "global" }).select("social").lean();
    const s = (doc?.social ?? {}) as Partial<SocialLinks>;
    return { ...EMPTY, ...Object.fromEntries(SOCIAL_KEYS.map((k) => [k, s[k] ?? ""])) };
  } catch {
    // Public pages must still render if the database is briefly unreachable.
    return { ...EMPTY };
  }
}

export async function updateSocialLinks(links: SocialLinks): Promise<SocialLinks> {
  await connectToDatabase();
  const $set = Object.fromEntries(SOCIAL_KEYS.map((k) => [`social.${k}`, links[k]]));
  await Settings.updateOne({ key: "global" }, { $set }, { upsert: true });
  return getSocialLinks();
}
