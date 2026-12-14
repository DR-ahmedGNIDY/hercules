import { Facebook, Instagram, Youtube } from "lucide-react";
import { cn } from "@/lib/utils";
import { SOCIAL_KEYS, type SocialKey, type SocialLinks } from "@/lib/social";

/** lucide has no TikTok glyph; a minimal note mark in the same 24px stroke style. */
function TikTok({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.4 2.6 2.2 4.4 5 4.7" />
    </svg>
  );
}

export const SOCIAL_META: Record<SocialKey, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  facebook: { label: "Facebook", Icon: Facebook },
  instagram: { label: "Instagram", Icon: Instagram },
  youtube: { label: "YouTube", Icon: Youtube },
  tiktok: { label: "TikTok", Icon: TikTok },
};

/** Round icon links to the coach's social pages; renders nothing when no link is set. */
export function SocialIcons({ links, className }: { links: SocialLinks; className?: string }) {
  const items = SOCIAL_KEYS.filter((k) => links[k]);
  if (items.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {items.map((k) => {
        const { label, Icon } = SOCIAL_META[k];
        return (
          <li key={k}>
            <a
              href={links[k]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <Icon className="h-[18px] w-[18px]" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
