"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Crown, MessageCircle, Star, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/ui/reveal";
import { useI18n } from "@/components/providers/i18n-provider";
import { SWIMMERS_BUNDLE } from "@/config/site-content";
import { cn, formatNumber } from "@/lib/utils";
import type { PackageDTO } from "@/lib/services/coaching-packages";
import type { PricingTextDTO } from "@/lib/services/site-content";

/**
 * Plans as a "pick your commitment" experience: a timeline of durations
 * (1 → 3 → 6 → 12 months → VIP) whose yellow track fills up to the chosen
 * plan, and a ticket that re-prints with the plan's price, savings and perks.
 */
export function Pricing({ packages, text, whatsappHref }: { packages: PackageDTO[]; text: PricingTextDTO; whatsappHref: string }) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const tr = (v: { ar: string; en: string }) => v[locale] || v.ar;
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  /** Coach's text from the dashboard, else the built-in copy. */
  const T = (v: { ar: string; en: string }, ar: string, en: string) => v[locale]?.trim() || (locale === "en" ? "" : v.ar.trim()) || L(ar, en);
  const reduce = useReducedMotion();

  const initial = Math.max(0, packages.findIndex((p) => p.popular));
  const [sel, setSel] = useState(initial);
  const p = packages[Math.min(sel, Math.max(0, packages.length - 1))] as PackageDTO | undefined;
  // The ticket re-mounts per plan, so remember the last price to roll from.
  const lastPrice = useRef(p?.price ?? 0);
  const rollFrom = lastPrice.current;
  useEffect(() => {
    if (p) lastPrice.current = p.price;
  }, [p]);
  if (!p) return null;
  const n = packages.length;
  const discount = p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : null;
  const perMonth = monthsOf(p) > 1 ? Math.round(p.price / p.months) : null;
  const saved = p.originalPrice ? p.originalPrice - p.price : 0;
  const cur = L("ج.م", "EGP");

  return (
    <section id="pricing" className="relative isolate scroll-mt-20 overflow-hidden bg-[#070707] py-20 text-white md:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute left-1/2 top-1/3 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      </div>

      <div className="container">
        {/* Head */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-3 text-sm font-semibold text-primary">
            <span className="h-px w-8 bg-primary" />
            {L("الاشتراكات", "Plans")}
            <span className="h-px w-8 bg-primary" />
          </p>
          <h2 className="mt-4 text-[clamp(2.25rem,4vw+1rem,3.75rem)] font-extrabold leading-[1.05] tracking-tight">
            {T(text.title, "اختار مدّتك…", "Pick your commitment…")}{" "}
            <span className="text-primary">{T(text.highlight, "والنتيجة علينا", "we’ll handle the results")}</span>
          </h2>
          <p className="mt-4 text-white/60">
            {T(text.subtitle, "كل ما طوّلت، كل ما الشهر بقى أرخص والنتيجة أثبت.", "The longer you commit, the cheaper each month — and the more the results stick.")}
          </p>
        </div>

        {/* Timeline selector */}
        <div className="relative mx-auto mt-14 max-w-4xl" role="radiogroup" aria-label={L("اختار الباقة", "Choose a plan")}>
          <div className="absolute top-6 h-1 rounded-full bg-white/10" style={{ insetInlineStart: `${50 / n}%`, insetInlineEnd: `${50 / n}%` }} aria-hidden>
            <motion.div
              className="absolute inset-y-0 start-0 rounded-full bg-primary shadow-[0_0_18px_hsl(var(--primary)/0.8)]"
              animate={{ width: n > 1 ? `${(sel / (n - 1)) * 100}%` : "0%" }}
              transition={{ duration: reduce ? 0 : 0.6, ease: EASE_OUT }}
            />
          </div>
          <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {packages.map((pk, i) => {
              const active = i === sel;
              const passed = i <= sel;
              const m = monthsOf(pk);
              const pm = m > 1 ? Math.round(pk.price / m) : m === 1 ? pk.price : null;
              return (
                <button
                  key={pk.id || i}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSel(i)}
                  className="group flex flex-col items-center gap-3 px-1 text-center focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "relative flex h-12 w-12 items-center justify-center rounded-full border-2 font-display text-lg transition-colors duration-300 group-focus-visible:ring-4 group-focus-visible:ring-primary/40",
                      passed ? "border-primary bg-primary text-black" : "border-white/20 bg-[#111] text-white/70 group-hover:border-white/50",
                    )}
                    dir="ltr"
                  >
                    {active && (
                      <motion.span layoutId="plan-ring" className="absolute -inset-2 rounded-full border-2 border-primary" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                    )}
                    {m > 0 ? m : <Crown className="h-5 w-5" />}
                    {pk.popular && (
                      <span className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-black">
                        <Star className="h-3 w-3 fill-current" />
                      </span>
                    )}
                  </span>
                  <span className={cn("text-xs font-bold leading-tight sm:text-sm", active ? "text-primary" : "text-white/80")}>{tr(pk.name)}</span>
                  {pm != null && (
                    <span className="hidden text-xs text-white/45 sm:block">
                      {formatNumber(pm, locale)} {cur}/{L("شهر", "mo")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ticket */}
        <div className="mx-auto mt-12 max-w-4xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={p.id || sel}
              initial={reduce ? false : { opacity: 0, y: 24, rotateX: -12 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              style={{ transformPerspective: 1200 }}
              className="grid overflow-visible drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)] lg:grid-cols-[0.95fr_1.05fr]"
            >
              {/* Stub */}
              <div className="relative overflow-hidden rounded-t-3xl bg-primary p-7 text-black sm:p-9 lg:rounded-e-none lg:rounded-s-3xl">
                <div
                  className="pointer-events-none absolute -bottom-10 -end-6 select-none font-display text-[11rem] leading-none text-black/[0.07]"
                  dir="ltr"
                  aria-hidden
                >
                  {monthsOf(p) > 0 ? monthsOf(p) : "VIP"}
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-extrabold sm:text-3xl">{tr(p.name)}</h3>
                    {tr(p.tagline) && <p className="mt-1 font-semibold text-black/65">{tr(p.tagline)}</p>}
                  </div>
                  {discount != null && (
                    <motion.span
                      initial={reduce ? false : { scale: 1.8, rotate: -30, opacity: 0 }}
                      animate={{ scale: 1, rotate: -12, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.25 }}
                      className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-2 border-dashed border-black bg-black text-primary"
                    >
                      <span className="text-[10px] font-bold">{L("وفّر", "SAVE")}</span>
                      <span className="font-display text-2xl leading-none" dir="ltr">
                        {discount}%
                      </span>
                    </motion.span>
                  )}
                </div>

                <div className="relative mt-8">
                  {p.originalPrice && (
                    <p className="text-lg font-semibold text-black/50 line-through decoration-2">
                      {formatNumber(p.originalPrice, locale)} {cur}
                    </p>
                  )}
                  <p className="flex items-end gap-2">
                    <span className="font-display text-7xl leading-[0.9] sm:text-8xl">
                      <AnimatedNumber from={rollFrom} value={p.price} />
                    </span>
                    <span className="pb-2 text-lg font-bold">{cur}</span>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                    {perMonth != null && (
                      <span className="rounded-full bg-black px-3 py-1 text-primary">
                        {L(`يعني ${formatNumber(perMonth, locale)} ج.م في الشهر`, `${formatNumber(perMonth, locale)} EGP / month`)}
                      </span>
                    )}
                    {saved > 0 && (
                      <span className="rounded-full border-2 border-black/80 px-3 py-0.5">
                        {L(`هتوفّر ${formatNumber(saved, locale)} ج.م`, `You save ${formatNumber(saved, locale)} EGP`)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Perks */}
              <div className="relative flex flex-col rounded-b-3xl border-t-2 border-dashed border-white/15 bg-[#141414] p-7 sm:p-9 lg:rounded-s-none lg:rounded-e-3xl lg:border-s-2 lg:border-t-0">
                {/* Ticket notches */}
                <span className="absolute -start-3 -top-3 h-6 w-6 rounded-full bg-[#070707]" aria-hidden />
                <span className="absolute -end-3 -top-3 h-6 w-6 rounded-full bg-[#070707] lg:-bottom-3 lg:-start-3 lg:end-auto lg:top-auto" aria-hidden />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/45">{L("هتاخد إيه", "What you get")}</p>
                  {p.popular && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                      <Star className="h-3 w-3 fill-current" />
                      {L("الأكثر اختياراً", "Most chosen")}
                    </span>
                  )}
                </div>

                <ul className="mt-6 flex-1 space-y-4">
                  {p.features.map((f, fi) => (
                    <motion.li
                      key={fi}
                      initial={reduce ? false : { opacity: 0, x: dir === "rtl" ? 16 : -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.15 + fi * 0.07, ease: EASE_OUT }}
                      className="flex items-start gap-3"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-black">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      <span className="text-base leading-relaxed text-white/90">{tr(f)}</span>
                    </motion.li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg" className="group flex-1">
                    <Link href={p.id ? `/register?package=${p.id}` : "/register"}>
                      {L(`اشترك في ${tr(p.name)}`, `Get ${tr(p.name)}`)}
                      <Arrow className="h-4 w-4 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white">
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" />
                      {L("اسأل الكابتن", "Ask the coach")}
                    </a>
                  </Button>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>

        {SWIMMERS_BUNDLE.comingSoon && (
          <div className="mx-auto mt-8 flex max-w-4xl flex-col gap-5 rounded-3xl border border-dashed border-white/15 p-7 md:flex-row md:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Waves className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">{tr(SWIMMERS_BUNDLE.title)}</h3>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white/60">{L("قريبًا", "Coming soon")}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-white/60">{tr(SWIMMERS_BUNDLE.desc)}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** VIP is an add-on tier, not a duration, even if it's stored with a month count. */
const isVip = (p: PackageDTO) => p.special;
/** Months shown on the timeline / ticket; 0 = no duration (VIP). */
const monthsOf = (p: PackageDTO) => (isVip(p) ? 0 : p.months);

/** Rolls the price from the previous plan's value to the new one. */
function AnimatedNumber({ from, value }: { from: number; value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : from);

  useEffect(() => {
    if (reduce || from === value) {
      setShown(value);
      return;
    }
    const c = animate(from, value, { duration: 0.8, ease: EASE_OUT, onUpdate: (v) => setShown(Math.round(v)) });
    return () => c.stop();
  }, [from, value, reduce]);

  return <span className="tabular-nums">{formatNumber(shown, "en")}</span>;
}
