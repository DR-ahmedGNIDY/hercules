"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  MessageCircle,
  MessagesSquare,
  PlayCircle,
  Quote,
  Salad,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { useI18n } from "@/components/providers/i18n-provider";
import { BRAND } from "@/config/brand";
import {
  CONTACT,
  FAQ,
  HERO,
  SERVICES,
  TESTIMONIALS,
} from "@/config/site-content";
import { cn } from "@/lib/utils";
import type { SocialLinks } from "@/lib/social";
import type { PackageDTO } from "@/lib/services/coaching-packages";
import type { PublicSiteContent } from "@/lib/services/site-content";
import { TransformationsShowcase } from "./transformations-showcase";
import { Hero } from "./hero";
import { CoachAbout } from "./coach-about";
import { Pricing } from "./pricing";

const SERVICE_ICONS = [PlayCircle, Salad, MessagesSquare];

export function Landing({ packages, social, site }: { packages: PackageDTO[]; social?: SocialLinks; site: PublicSiteContent }) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const tr = (v: { ar: string; en: string }) => v[locale] || v.ar;
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const wa = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(CONTACT.whatsappGreeting[locale])}`;
  const coachName = locale === "ar" ? `كابتن ${BRAND.coach.ar}` : `Coach ${BRAND.coach.en}`;

  return (
    <main className="overflow-x-clip">
      {/* ───────── Hero ───────── */}
      <Hero banner={site.banner} coachName={coachName} />

      {/* ───────── Services ───────── */}
      <section id="services" className="scroll-mt-20 py-20 md:py-28">
        <div className="container">
          <SectionHead eyebrow={L("إزاي بنشتغل", "How it works")} title={L("كل اللي محتاجه في مكان واحد", "Everything you need, in one place")} />
          <div className="grid gap-5 md:grid-cols-3">
            {SERVICES.map((s, i) => {
              const Icon = SERVICE_ICONS[i] ?? PlayCircle;
              return (
                <Reveal key={i} delay={i * 0.08}>
                  <article className="lift h-full rounded-3xl border border-border/60 bg-card p-7 shadow-soft">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="text-4xl font-bold text-muted-foreground/25 tabular-nums" dir="ltr">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="mt-6 text-xl font-semibold">{tr(s.title)}</h3>
                    <p className="mt-2 leading-relaxed text-muted-foreground">{tr(s.desc)}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── About the coach ───────── */}
      <CoachAbout photos={site.coachPhotos.slice(0, 3)} social={social} whatsappHref={wa} />

      {/* ───────── Coach gallery (auto-scrolling strips) ───────── */}
      {site.coachPhotos.length > 0 && (
        <section id="gallery" className="scroll-mt-20 py-20 md:py-28">
          <div className="container">
            <SectionHead
              eyebrow={L("من داخل الجيم", "Inside the gym")}
              title={coachName}
              subtitle={L("لقطات من التمرين اليومي مع الكابتن.", "Moments from the coach's daily training.")}
            />
          </div>
          <CoachMarquee images={site.coachPhotos} alt={coachName} />
        </section>
      )}

      {/* ───────── Results ───────── */}
      {site.transformations.length > 0 && (
        <section id="results" className="scroll-mt-20 py-20 md:py-28">
          <div className="container">
            <SectionHead
              eyebrow={L("نتائج حقيقية", "Real results")}
              title={L("تحوّلات العملاء", "Client transformations")}
              subtitle={L("قبل وبعد — نتائج فعلية بالالتزام والمتابعة الصح.", "Before and after — real change with the right commitment and follow-up.")}
            />
          </div>
          <TransformationsShowcase items={site.transformations} />
        </section>
      )}

      {/* ───────── Pricing ───────── */}
      {site.pricing.visible && <Pricing packages={packages} text={site.pricing} whatsappHref={wa} />}

      {/* ───────── Testimonials ───────── */}
      <section id="testimonials" className="scroll-mt-20 py-20 md:py-28">
        <div className="container">
          <SectionHead eyebrow={L("آراء العملاء", "Testimonials")} title={L("الناس بتقول إيه", "What people say")} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((tm, i) => (
              <Reveal key={i} delay={(i % 3) * 0.06}>
                <figure className="h-full rounded-3xl border border-border/60 bg-card p-6 shadow-soft">
                  <Quote className="h-6 w-6 text-primary/40" aria-hidden />
                  <blockquote className="mt-3 leading-relaxed">{tr(tm.quote)}</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {tr(tm.name).charAt(0)}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{tr(tm.name)}</span>
                      <span className="flex gap-0.5 text-primary" aria-label={L("٥ نجوم", "5 stars")}>
                        {Array.from({ length: 5 }, (_, s) => (
                          <Star key={s} className="h-3 w-3 fill-current" />
                        ))}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section id="faq" className="scroll-mt-20 bg-card/50 py-20 md:py-28">
        <div className="container max-w-3xl">
          <SectionHead eyebrow={L("الأسئلة الشائعة", "FAQ")} title={L("أسئلة بتتكرر", "Common questions")} />
          <div className="space-y-3">
            {FAQ.map((f, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <details className="group rounded-2xl border border-border/60 bg-card px-5 shadow-soft [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold">
                    {tr(f.q)}
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 leading-relaxed text-muted-foreground">{tr(f.a)}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Final CTA ───────── */}
      <section className="py-20 md:py-28">
        <div className="container">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 px-6 py-16 text-center text-white md:px-12 md:py-20">
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,hsl(var(--primary)/0.45),transparent_70%)]"
                aria-hidden
              />
              <div className="relative">
                <Image
                  src={BRAND.images.avatar}
                  alt=""
                  width={72}
                  height={72}
                  className="mx-auto rounded-full ring-4 ring-white/10"
                />
                <h2 className="text-headline mt-6">
                  {tr(HERO.titleLine1)} <span className="text-primary">{tr(HERO.titleLine2)}</span>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-lg text-white/70">{L("دلوقتي وقت تبدأ.", "Now is the time to start.")}</p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button asChild size="lg" className="w-full sm:w-auto">
                    <Link href="/register">
                      {L("اشترك الآن", "Subscribe now")}
                      <Arrow className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="w-full border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white sm:w-auto"
                  >
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" />
                      {L("اسأل الكابتن على واتساب", "Ask the coach on WhatsApp")}
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Floating WhatsApp */}
      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={L("تواصل على واتساب", "Chat on WhatsApp")}
        className="press fixed bottom-5 end-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-elevated transition-transform hover:scale-105"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </main>
  );
}

function SectionHead({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
      <p className="text-eyebrow">{eyebrow}</p>
      <h2 className="text-headline mt-3">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-muted-foreground">{subtitle}</p>}
    </Reveal>
  );
}

/**
 * Two full-bleed rows of coach photos drifting sideways in opposite directions.
 * Each row is duplicated so the CSS loop (translateX 0 → -50%) is seamless; it
 * pauses on hover and stops entirely for users who prefer reduced motion.
 */
function CoachMarquee({ images, alt }: { images: string[]; alt: string }) {
  const mid = Math.ceil(images.length / 2);
  const rows = [images.slice(0, mid), images.slice(mid)].filter((r) => r.length > 0);
  return (
    <div
      dir="ltr"
      className="group/marquee space-y-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] md:space-y-6"
      role="list"
      aria-label={alt}
    >
      {rows.map((row, r) => (
        <div key={r} className="overflow-hidden">
          <div
            className={cn(
              "flex w-max gap-4 group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none md:gap-6",
              r % 2 === 0 ? "animate-marquee-slow" : "animate-marquee-slow-reverse",
            )}
          >
            {[...row, ...row, ...row, ...row].map((src, i) => (
              <div
                key={i}
                role={i < row.length ? "listitem" : undefined}
                aria-hidden={i >= row.length || undefined}
                className="group/photo relative aspect-[2/3] w-[44vw] max-w-[260px] shrink-0 overflow-hidden rounded-3xl border border-border/60 bg-muted shadow-soft sm:w-[220px] md:w-[260px]"
              >
                <Image
                  src={src}
                  alt={i < row.length ? `${alt} ${i + 1}` : ""}
                  fill
                  sizes="(min-width: 768px) 260px, 44vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover/photo:scale-110"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover/photo:opacity-100"
                  aria-hidden
                />
                <div className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover/photo:scale-x-100" aria-hidden />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

