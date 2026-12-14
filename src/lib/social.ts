/** The coach's social pages, shown as icons on the public site and in the client app. Browser-safe (no DB). */
export const SOCIAL_KEYS = ["facebook", "instagram", "youtube", "tiktok"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
export type SocialLinks = Record<SocialKey, string>;

export const EMPTY_SOCIAL_LINKS: SocialLinks = { facebook: "", instagram: "", youtube: "", tiktok: "" };
