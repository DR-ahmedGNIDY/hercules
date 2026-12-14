"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2, Timer, TrendingDown, TrendingUp } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/components/providers/i18n-provider";
import { formatDuration, formatWeightChange } from "@/lib/site-format";
import { cn } from "@/lib/utils";
import type { TransformationDTO } from "@/lib/services/site-content";

/**
 * Client transformations as before/after cards drifting sideways in the
 * coach's order: #1 on the right, then #2, #3 … to the left (always RTL).
 * Clicking a card opens every photo full size.
 */
export function TransformationsShowcase({ items }: { items: TransformationDTO[] }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [open, setOpen] = useState<TransformationDTO | null>(null);

  if (items.length === 0) return null;

  // Few cards: show them still and centered. Otherwise repeat the list until it
  // is comfortably wider than the screen, then double it for a seamless loop.
  const animate = items.length >= 3;
  const base = animate ? Array.from({ length: Math.max(1, Math.ceil(8 / items.length)) }, () => items).flat() : items;
  const track = animate ? [...base, ...base] : base;

  return (
    <>
      <div
        dir="rtl"
        className={cn(
          "group/marquee overflow-hidden py-2",
          animate && "[mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]",
        )}
        role="list"
        aria-label={L("تحولات العملاء", "Client transformations")}
      >
        <div
          className={cn(
            "flex gap-5 md:gap-7",
            animate
              ? "w-max animate-marquee-rtl group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none"
              : "flex-wrap justify-center px-4",
            open && "[animation-play-state:paused]",
          )}
          style={animate ? { animationDuration: `${base.length * 7}s` } : undefined}
        >
          {track.map((t, i) => {
            const copy = animate && i >= items.length;
            return <TransformationCard key={i} t={t} hidden={copy} onOpen={() => setOpen(t)} />;
          })}
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {L("اضغط على أي تحوّل لمشاهدة الصور كاملة", "Tap any transformation to see the full photos")}
      </p>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && <TransformationLightbox t={open} />}
      </Dialog>
    </>
  );
}

function TransformationCard({ t, hidden, onOpen }: { t: TransformationDTO; hidden?: boolean; onOpen: () => void }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const duration = formatDuration(t.durationValue, t.durationUnit, locale);
  const change = formatWeightChange(t.weightBefore, t.weightAfter, locale);
  const lost = t.weightBefore && t.weightAfter ? t.weightAfter < t.weightBefore : true;
  const hasFooter = Boolean(t.name || t.note || change);

  return (
    <button
      type="button"
      role={hidden ? undefined : "listitem"}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : 0}
      onClick={onOpen}
      aria-label={[L("تحوّل", "Transformation"), t.name, duration].filter(Boolean).join(" — ")}
      className="group/card w-[86vw] max-w-[400px] shrink-0 self-start overflow-hidden rounded-[1.75rem] border border-border/60 bg-card text-start shadow-soft transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:w-[380px]"
    >
      <div dir="rtl" className="relative grid grid-cols-2 gap-[3px] bg-border/60">
        <Side photos={t.before.map((p) => p.url)} label={L("قبل", "Before")} />
        <Side photos={t.after.map((p) => p.url)} label={L("بعد", "After")} accent />

        {duration && (
          <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-1.5 text-sm font-bold text-primary-foreground shadow-lg ring-4 ring-card">
            <Timer className="h-4 w-4" />
            {duration}
          </span>
        )}
        <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover/card:opacity-100" aria-hidden>
          <Maximize2 className="h-4 w-4" />
        </span>
      </div>

      {hasFooter && (
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0">
            {t.name && <p className="truncate font-semibold">{t.name}</p>}
            {t.note && <p className="truncate text-sm text-muted-foreground">{t.note}</p>}
          </div>
          {change && (
            <span dir="ltr" className="flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary">
              {lost ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
              {change}
            </span>
          )}
        </div>
      )}
    </button>
  );
}

/** One side of the card. With two photos they cross-fade on a loop. */
function Side({ photos, label, accent }: { photos: string[]; label: string; accent?: boolean }) {
  return (
    <div className="relative aspect-[3/4] overflow-hidden bg-muted">
      {photos.slice(0, 2).map((src, i) => (
        <Image
          key={src + i}
          src={src}
          alt=""
          fill
          sizes="(min-width: 640px) 190px, 43vw"
          className={cn(
            "object-cover transition-transform duration-700 ease-out group-hover/card:scale-105",
            i === 1 && "animate-photo-swap motion-reduce:hidden",
          )}
        />
      ))}
      <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/50 to-transparent" aria-hidden />
      <span
        className={cn(
          "absolute top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide shadow",
          accent ? "start-3 bg-primary text-primary-foreground" : "start-3 bg-black/65 text-white backdrop-blur",
        )}
      >
        {label}
      </span>
      {photos.length > 1 && (
        <span className="absolute end-3 top-3.5 flex gap-1" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
        </span>
      )}
    </div>
  );
}

function TransformationLightbox({ t }: { t: TransformationDTO }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const duration = formatDuration(t.durationValue, t.durationUnit, locale);
  const change = formatWeightChange(t.weightBefore, t.weightAfter, locale);
  const kg = (n: number) => (locale === "ar" ? `${n.toLocaleString("ar-EG")} كجم` : `${n} kg`);

  return (
    <DialogContent className="max-h-[94svh] overflow-y-auto p-4 sm:max-w-3xl sm:p-6">
      <DialogHeader className="text-start">
        <DialogTitle className="flex flex-wrap items-center gap-2">
          {t.name || L("تحوّل عميل", "Client transformation")}
          {duration && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
              <Timer className="h-4 w-4" />
              {duration}
            </span>
          )}
        </DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {t.weightBefore && t.weightAfter ? (
            <span dir="ltr" className="font-medium text-foreground">
              {locale === "ar" ? `${kg(t.weightAfter)} ← ${kg(t.weightBefore)}` : `${kg(t.weightBefore)} → ${kg(t.weightAfter)}`}
              <span className="ms-2 text-primary">({change})</span>
            </span>
          ) : null}
          {t.note && <span>{t.note}</span>}
        </DialogDescription>
      </DialogHeader>

      <div dir="rtl" className="grid grid-cols-2 gap-3 sm:gap-4">
        {[
          { label: L("قبل", "Before"), photos: t.before, accent: false },
          { label: L("بعد", "After"), photos: t.after, accent: true },
        ].map((side) => (
          <div key={side.label} className="space-y-3">
            <p className={cn("text-center text-sm font-bold uppercase tracking-wide", side.accent ? "text-primary" : "text-muted-foreground")}>{side.label}</p>
            {side.photos.map((p) => (
              <div key={p.id} className={cn("relative aspect-[3/4] overflow-hidden rounded-2xl border-2 bg-black", side.accent ? "border-primary/60" : "border-border/60")}>
                <Image src={p.url} alt={side.label} fill sizes="(min-width: 640px) 360px, 45vw" className="object-contain" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </DialogContent>
  );
}
