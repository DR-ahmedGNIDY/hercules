"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/ui/reveal";
import { SocialIcons } from "@/components/brand/social-icons";
import { useI18n } from "@/components/providers/i18n-provider";
import { BRAND } from "@/config/brand";
import { CREDENTIALS, STATS } from "@/config/site-content";
import { cn } from "@/lib/utils";
import type { SocialLinks } from "@/lib/social";

const FRAME = "polygon(10% 0%, 100% 0%, 90% 100%, 0% 100%)";

/**
 * "Your coach" as a magazine-style profile: a layered photo collage (slanted
 * main frame + two tilted prints drifting at different scroll speeds), the
 * name set large, numbered credentials and count-up stats.
 */
export function CoachAbout({ photos, social, whatsappHref }: { photos: string[]; social?: SocialLinks; whatsappHref: string }) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const tr = (v: { ar: string; en: string }) => v[locale] || v.ar;
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const reduce = useReducedMotion();
  const coach = BRAND.coach[locale];
  const [first, ...rest] = coach.split(" ");
  const years = STATS.find((s) => /year|سن/i.test(s.label.en + s.label.ar));

  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const yMain = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const yA = useTransform(scrollYProgress, [0, 1], [70, -70]);
  const yB = useTransform(scrollYProgress, [0, 1], [110, -40]);
  const wordX = useTransform(scrollYProgress, [0, 1], ["8%", "-8%"]);

  const [main, second, third] = photos;

  return (
    <section ref={ref} id="about" className="relative isolate scroll-mt-20 overflow-hidden bg-card/50 py-20 md:py-32">
      {/* Watermark */}
      <motion.div
        aria-hidden
        dir="ltr"
        style={reduce ? undefined : { x: wordX }}
        className="pointer-events-none absolute inset-x-0 top-6 -z-10 select-none whitespace-nowrap text-center font-display text-[24vw] uppercase leading-none text-transparent [-webkit-text-stroke:1px_hsl(var(--foreground)/0.07)] md:top-0"
      >
        The Coach
      </motion.div>

      <div className="container grid items-center gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        {/* ── Collage ── */}
        <div className="relative mx-auto aspect-[5/6] w-full max-w-[30rem]">
          {main && (
            <motion.div style={reduce ? undefined : { y: yMain }} className="absolute inset-y-[4%] start-0 w-[66%]">
              <motion.div
                initial={{ opacity: 0, x: 0, y: 0 }}
                whileInView={{ opacity: 1, x: dir === "rtl" ? 14 : -14, y: 14 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: 0.3, ease: EASE_OUT }}
                className="absolute inset-0 bg-primary"
                style={{ clipPath: FRAME }}
                aria-hidden
              />
              <motion.div
                initial={{ clipPath: "polygon(10% 100%, 100% 100%, 90% 100%, 0% 100%)" }}
                whileInView={{ clipPath: FRAME }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 1.1, ease: EASE_OUT }}
                className="relative h-full overflow-hidden bg-muted"
              >
                <Image src={main} alt={coach} fill sizes="(min-width: 1024px) 20rem, 60vw" className="object-cover object-top" />
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
              </motion.div>
            </motion.div>
          )}

          {second && (
            <Print src={second} alt={coach} y={reduce ? undefined : yA} rotate={dir === "rtl" ? -5 : 5} className="end-0 top-0 w-[44%]" delay={0.2} />
          )}
          {third && (
            <Print src={third} alt={coach} y={reduce ? undefined : yB} rotate={dir === "rtl" ? 6 : -6} className="bottom-[2%] end-[4%] w-[40%]" delay={0.35} />
          )}

          {years && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.5, ease: EASE_OUT }}
              className="absolute -bottom-4 start-[-0.5rem] z-20 flex h-28 w-28 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_20px_50px_-15px_hsl(var(--primary)/0.7)] ring-8 ring-background sm:h-32 sm:w-32"
            >
              <span className="font-display text-5xl leading-none sm:text-6xl" dir="ltr">
                {years.value}
              </span>
              <span className="mt-1 text-xs font-bold">{tr(years.label)}</span>
            </motion.div>
          )}
        </div>

        {/* ── Profile ── */}
        <div>
          <motion.p
            initial={{ opacity: 0, x: dir === "rtl" ? 20 : -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="flex items-center gap-3 text-sm font-semibold text-primary"
          >
            <span className="h-px w-10 bg-primary" />
            {L("مين الكابتن", "Meet your coach")}
          </motion.p>

          <h2 className="mt-4 font-extrabold leading-[0.95] tracking-tight">
            <span className="block overflow-hidden text-xl text-muted-foreground sm:text-2xl">
              <motion.span className="block" initial={{ y: "100%" }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: EASE_OUT }}>
                {L("الكابتن", "Coach")}
              </motion.span>
            </span>
            <span className="mt-2 block overflow-hidden pb-[0.1em] text-[clamp(3rem,6vw+1rem,5.5rem)]">
              <motion.span className="block" initial={{ y: "100%" }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.08, ease: EASE_OUT }}>
                {first} <span className="text-primary">{rest.join(" ")}</span>
              </motion.span>
            </span>
          </h2>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
          >
            {tr(BRAND.description)}
          </motion.p>

          <ol className="mt-10 border-t border-border/70">
            {CREDENTIALS.map((c, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: EASE_OUT }}
                className="group relative flex items-center gap-5 overflow-hidden border-b border-border/70 py-4"
              >
                <span className="absolute inset-0 -z-10 origin-right scale-x-0 bg-primary/[0.07] transition-transform duration-500 ease-out group-hover:scale-x-100 ltr:origin-left" aria-hidden />
                <span className="w-10 shrink-0 font-display text-2xl text-transparent transition-colors duration-300 [-webkit-text-stroke:1px_hsl(var(--primary))] group-hover:text-primary" dir="ltr">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-base font-medium leading-relaxed sm:text-lg">{tr(c)}</span>
              </motion.li>
            ))}
          </ol>

          <div className="mt-10 grid grid-cols-3 divide-x divide-border/70 rtl:divide-x-reverse">
            {STATS.map((s) => (
              <div key={s.value} className="px-4 text-center first:ps-0 sm:text-start">
                <div className="font-display text-4xl tracking-wide sm:text-5xl" dir="ltr">
                  <CountUp value={s.value} />
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{tr(s.label)}</div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="group">
              <Link href="/register">
                {L("ابدأ مع الكابتن", "Train with the coach")}
                <Arrow className="h-4 w-4 transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                {L("كلّم الكابتن", "Message the coach")}
              </a>
            </Button>
            {social && <SocialIcons links={social} className="ms-1" />}
          </div>
        </div>
      </div>
    </section>
  );
}

/** A tilted photo "print" that straightens on hover. */
function Print({
  src,
  alt,
  y,
  rotate,
  className,
  delay,
}: {
  src: string;
  alt: string;
  y?: MotionValue<number>;
  rotate: number;
  className: string;
  delay: number;
}) {
  return (
    <motion.div style={y ? { y } : undefined} className={cn("absolute z-10", className)}>
      <motion.div
        initial={{ opacity: 0, rotate: 0, scale: 0.85 }}
        whileInView={{ opacity: 1, rotate, scale: 1 }}
        whileHover={{ rotate: 0, scale: 1.04 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, delay, ease: EASE_OUT }}
        className="relative aspect-[3/4] overflow-hidden rounded-2xl border-[5px] border-background bg-muted shadow-[0_25px_60px_-20px_rgba(0,0,0,0.75)]"
      >
        <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 14rem, 40vw" className="object-cover object-top" />
      </motion.div>
    </motion.div>
  );
}

/** Counts "500+" up from 0 when it scrolls into view; non-numeric values (24/7) stay as they are. */
function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const m = /^(\d+)(\D*)$/.exec(value);
  const [shown, setShown] = useState(m && !reduce ? `0${m[2]}` : value);

  useEffect(() => {
    if (!m || !inView || reduce) return;
    const target = Number(m[1]);
    const controls = animate(0, target, {
      duration: 1.6,
      ease: EASE_OUT,
      onUpdate: (v) => setShown(`${Math.round(v)}${m[2]}`),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return <span ref={ref}>{shown}</span>;
}
