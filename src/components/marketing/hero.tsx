"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowLeft, ArrowRight, BadgeCheck, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/ui/reveal";
import { useI18n } from "@/components/providers/i18n-provider";
import { BRAND } from "@/config/brand";
import { HERO, PILLARS, STATS } from "@/config/site-content";
import { cn } from "@/lib/utils";

/** Parallelogram that echoes the slanted cuts in the logo. */
const FRAME = "polygon(14% 0%, 100% 0%, 86% 100%, 0% 100%)";
const FRAME_HIDDEN = "polygon(14% 100%, 100% 100%, 86% 100%, 0% 100%)";

/**
 * Cinematic hero: the coach's photo in a slanted frame, sitting *between* two
 * copies of a giant HERCULES wordmark (solid behind, outline in front), with a
 * spinning logo seal, a vertical name strip and scroll/pointer parallax.
 * Always dark, whatever the site theme — it is a poster, not a panel.
 */
export function Hero({ banner, coachName }: { banner: string; coachName: string }) {
  const { locale, dir } = useI18n();
  const tr = (v: { ar: string; en: string }) => v[locale] || v.ar;
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const reduce = useReducedMotion();
  // On phones the copy sits *below* the photo, so it must not fade or drift while being read.
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const scrollFx = desktop && !reduce;

  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const wordX = useTransform(scrollYProgress, [0, 1], ["0%", "-14%"]);
  const photoY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // Pointer parallax (desktop): the photo and the word drift in opposite directions.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const photoPX = useTransform(sx, (v) => v * 14);
  const photoPY = useTransform(sy, (v) => v * 10);
  const wordPX = useTransform(sx, (v) => v * -26);

  function onPointerMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  const lines = [tr(HERO.titleLine1), tr(HERO.titleLine2)];

  return (
    <section
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative isolate -mt-16 overflow-hidden bg-[#070707] pt-16 text-white"
    >
      {/* ── Backdrop: yellow glow, faint grid, film grain ── */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-1/4 end-[-10%] h-[90%] w-[70%] rounded-full bg-[radial-gradient(closest-side,hsl(var(--primary)/0.28),transparent)] blur-2xl" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="absolute inset-0 opacity-[0.12] mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')]" />
      </div>

      {/* ── Giant wordmark, solid copy (behind the photo) — desktop ── */}
      <GiantWord x={wordX} px={wordPX} variant="solid" className="hidden lg:block" />

      <div className="container relative grid min-h-[calc(100svh-4rem)] items-center gap-6 pb-10 pt-4 lg:grid-cols-[1fr_1.05fr] lg:gap-4 lg:pb-[12vw] lg:pt-6">
        {/* ── Copy ── */}
        <motion.div style={scrollFx ? { y: contentY, opacity: fade } : undefined} className="relative z-30 order-2 text-center lg:order-1 lg:text-start">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-medium backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            {tr(HERO.eyebrow)}
          </motion.span>

          <h1 className="mt-6 text-[clamp(2.75rem,7vw+0.5rem,6rem)] font-extrabold leading-[1.02] tracking-tight">
            {lines.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.08em]">
                <motion.span
                  className={cn("block", i === 1 && "text-primary")}
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: EASE_OUT }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.45 }}
            className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-white/70 lg:mx-0"
          >
            {tr(HERO.subtitle)}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease: EASE_OUT }}
            className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
          >
            <Button asChild size="lg" className="group w-full shadow-[0_10px_40px_-10px_hsl(var(--primary)/0.8)] sm:w-auto">
              <Link href="/register">
                {tr(HERO.ctaPrimary)}
                <Arrow className="h-4 w-4 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white sm:w-auto">
              <Link href="/login">{tr(HERO.ctaSecondary)}</Link>
            </Button>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="mx-auto mt-10 grid max-w-md grid-cols-3 divide-x divide-white/10 rtl:divide-x-reverse lg:mx-0"
          >
            {STATS.map((s) => (
              <div key={s.value} className="px-3 text-center first:ps-0 lg:text-start">
                <dt className="sr-only">{tr(s.label)}</dt>
                <dd className="font-display text-4xl tracking-wide tabular-nums" dir="ltr">
                  {s.value}
                </dd>
                <dd className="mt-1 text-sm text-white/55">{tr(s.label)}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        {/* ── Photo ── */}
        <motion.div style={scrollFx ? { y: photoY } : undefined} className="relative z-20 order-1 mx-auto lg:order-2">
          {/* Mobile: the giant word sits behind the photo here instead of across the section. */}
          <GiantWord x={wordX} px={wordPX} variant="solid" className="lg:hidden" compact />

          <motion.div style={{ x: photoPX, y: photoPY }} className="relative mx-auto w-fit">
            {/* Yellow offset frame */}
            <motion.div
              aria-hidden
              initial={{ opacity: 0, x: 0, y: 0 }}
              animate={{ opacity: 1, x: dir === "rtl" ? -18 : 18, y: 18 }}
              transition={{ duration: 0.9, delay: 0.5, ease: EASE_OUT }}
              className="absolute inset-0 bg-primary"
              style={{ clipPath: FRAME }}
            />
            <motion.div
              initial={{ clipPath: FRAME_HIDDEN }}
              animate={{ clipPath: FRAME }}
              transition={{ duration: 1.2, delay: 0.1, ease: EASE_OUT }}
              className="relative aspect-[4/5] h-[min(58svh,28rem)] overflow-hidden bg-neutral-900 sm:h-[min(62svh,32rem)] lg:h-[min(70svh,38rem)]"
            >
              <motion.div
                className="absolute inset-0"
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.6, ease: EASE_OUT }}
              >
                <Image
                  src={banner}
                  alt={coachName}
                  fill
                  priority
                  sizes="(min-width: 1024px) 34rem, 26rem"
                  className="object-cover object-top"
                />
              </motion.div>
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden />
              {/* Desktop: name tag over the bottom of the photo. */}
              <div className="absolute inset-x-0 bottom-0 hidden items-end justify-center p-5 pb-6 lg:flex">
                <CoachTag name={coachName} />
              </div>
            </motion.div>
          </motion.div>

          {/* Mobile/tablet: name tag under the photo so it doesn't cover it. */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.9, ease: EASE_OUT }}
            className="relative z-30 mt-9 flex justify-center lg:hidden"
          >
            <CoachTag name={coachName} />
          </motion.div>

          {/* Outline copy of the word, in front of the photo (desktop uses the section-wide one). */}
          <GiantWord x={wordX} px={wordPX} variant="outline" className="lg:hidden" compact />

          <Seal />
        </motion.div>
      </div>

      {/* ── Giant wordmark, outline copy (in front of the photo) — desktop ── */}
      <GiantWord x={wordX} px={wordPX} variant="outline" className="hidden lg:block" />

      {/* ── Vertical name strip ── */}
      <div
        className="pointer-events-none absolute end-5 top-1/2 z-30 hidden -translate-y-1/2 items-center gap-4 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.35em] text-white/45 xl:flex"
        style={{ writingMode: "vertical-rl" }}
        dir="ltr"
        aria-hidden
      >
        <span className="h-16 w-px bg-white/25" />
        Coach {BRAND.coach.en}
        <span className="text-primary">✦</span>
        Personal Trainer
        <span className="h-16 w-px bg-white/25" />
      </div>

      {/* ── Scroll cue ── */}
      <motion.a
        href="#services"
        aria-label={locale === "ar" ? "انزل لتحت" : "Scroll down"}
        style={{ opacity: fade }}
        className="absolute bottom-5 left-1/2 z-30 hidden -translate-x-1/2 flex-col items-center gap-1 text-white/50 transition-colors hover:text-primary lg:flex"
      >
        <span className="flex h-10 w-6 justify-center rounded-full border border-current pt-2">
          <span className="h-2 w-1 animate-bounce rounded-full bg-current" />
        </span>
        <ChevronDown className="h-4 w-4" />
      </motion.a>

      {/* ── Crossed pillar tapes ── */}
      <Tapes />
    </section>
  );
}

/** The giant HERCULES wordmark. Two copies (solid + outline) sandwich the photo. */
function GiantWord({
  x,
  px,
  variant,
  className,
  compact,
}: {
  x: MotionValue<string>;
  px: MotionValue<number>;
  variant: "solid" | "outline";
  className?: string;
  compact?: boolean;
}) {
  return (
    <motion.div
      aria-hidden
      dir="ltr"
      style={{ x: px }}
      className={cn(
        "pointer-events-none absolute select-none",
        compact ? "inset-x-[-40%] top-[62%]" : "inset-x-0 bottom-[3.75rem]",
        variant === "solid" ? (compact ? "-z-10" : "z-0") : compact ? "z-10" : "z-20",
        className,
      )}
    >
      <motion.div
        style={{ x }}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.1, delay: 0.25, ease: EASE_OUT }}
        className={cn(
          "whitespace-nowrap text-center font-display uppercase leading-[0.8]",
          compact ? "text-[30vw]" : "text-[14.5vw]",
          variant === "solid"
            ? "text-primary"
            : "text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.55)]",
        )}
      >
        Hercules
      </motion.div>
    </motion.div>
  );
}

/** Spinning circular seal with the logo in the middle. */
function Seal() {
  const text = "HERCULES SCHOOL ✦ PERSONAL TRAINER ✦ ONLINE COACH ✦ ";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 1, delay: 0.9, ease: EASE_OUT }}
      className="absolute -top-5 end-[-0.75rem] z-30 h-24 w-24 sm:h-28 sm:w-28 lg:-top-6 lg:end-[-1.5rem] lg:h-36 lg:w-36"
      aria-hidden
    >
      <div className="absolute inset-0 rounded-full bg-black/70 shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_20px_50px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md" />
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spin-slow motion-reduce:animate-none">
        <defs>
          <path id="seal-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-white font-sans text-[15px] font-bold tracking-[0.18em]">
          <textPath href="#seal-circle" textLength="490">
            {text}
          </textPath>
        </text>
      </svg>
      <div className="absolute inset-[27%] overflow-hidden rounded-full ring-2 ring-primary">
        <Image src={BRAND.images.logo} alt="" fill sizes="80px" className="object-cover" />
      </div>
    </motion.div>
  );
}

/** Two crossed, tilted tapes with the pillars running in opposite directions. */
function Tapes() {
  const row = [...PILLARS, ...PILLARS, ...PILLARS, ...PILLARS];
  return (
    <div className="relative z-30 -mb-6 h-28 md:h-32" dir="ltr" aria-hidden>
      <div className="absolute inset-x-[-5%] top-8 -rotate-[2.5deg] border-y border-white/10 bg-neutral-900 py-3">
        <div className="flex w-max animate-marquee-slow-reverse gap-8 whitespace-nowrap font-display text-lg uppercase tracking-[0.2em] text-white/40 [animation-duration:55s]">
          {row.map((p, i) => (
            <span key={i} className="flex items-center gap-8">
              {p}
              <span className="text-primary/60">✦</span>
            </span>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-[-5%] top-8 rotate-[2deg] bg-primary py-3 shadow-[0_10px_40px_-10px_hsl(var(--primary)/0.6)]">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap font-display text-lg uppercase tracking-[0.2em] text-primary-foreground [animation-duration:45s]">
          {row.map((p, i) => (
            <span key={i} className="flex items-center gap-8">
              {p}
              <span>✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function CoachTag({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 py-1.5 pe-4 ps-1.5 backdrop-blur-xl">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <BadgeCheck className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold">{name}</span>
    </span>
  );
}
