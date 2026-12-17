"use client";

import { MessageCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import { DEFAULT_MAX_CLIENTS, PLATFORM_SUPPORT_PHONE, PLATFORM_SUPPORT_WHATSAPP } from "@/config/brand";

/**
 * Shown when a coach hits their client cap: explains the limit and opens a
 * WhatsApp chat with the platform team to raise it.
 */
export function ClientLimitNotice({
  max = DEFAULT_MAX_CLIENTS,
  compact,
  className,
}: {
  max?: number;
  compact?: boolean;
  className?: string;
}) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const text = L(
    `أهلاً، وصلت للحد الأقصى (${max} عميل) على HERCULES وعايز أزوّد عدد العملاء.`,
    `Hi, I've reached the ${max}-client limit on HERCULES and would like to add more clients.`,
  );
  const href = `https://wa.me/${PLATFORM_SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;

  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10",
        compact ? "flex-col p-3 sm:flex-row sm:items-center" : "flex-col items-center p-6 text-center",
        className,
      )}
    >
      {!compact && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-600">
          <Users className="h-6 w-6" />
        </span>
      )}
      <div className={cn("min-w-0", compact && "flex-1")}>
        <p className="font-semibold">
          {L(`وصلت للحد الأقصى: ${max} عميل`, `You've reached the limit: ${max} clients`)}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {L("عشان تضيف عملاء أكتر تواصل معانا على واتساب.", "To add more clients, contact us on WhatsApp.")}
        </p>
      </div>
      <Button asChild className="shrink-0 bg-[#25D366] text-white hover:bg-[#1ebe5b]">
        <a href={href} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="h-4 w-4" />
          {L("تواصل معانا", "Contact us")}
          <span className="text-xs opacity-80" dir="ltr">{PLATFORM_SUPPORT_PHONE}</span>
        </a>
      </Button>
    </div>
  );
}
