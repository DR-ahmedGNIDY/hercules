"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Drumstick,
  Dumbbell,
  Footprints,
  Gauge,
  HeartPulse,
  Loader2,
  LogOut,
  Moon,
  Target,
  Trash2,
  UserRound,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/brand/language-switcher";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/ui/reveal";
import { useI18n } from "@/components/providers/i18n-provider";
import { INTAKE_CHAPTERS, cleanIntake, isAsked, noteKey, wantsNote, type IntakeAnswers } from "@/config/intake-form";
import { saveIntakeDraftAction, submitIntakeAction } from "@/lib/actions/intake";
import { cn } from "@/lib/utils";
import { IntakeField } from "./intake-fields";

const ICONS: Record<string, LucideIcon> = {
  personal: UserRound,
  goals: Target,
  medical: HeartPulse,
  activity: Footprints,
  food: Utensils,
  taste: Drumstick,
  consumption: Gauge,
  sleep: Moon,
  training: Dumbbell,
};
const LAST = INTAKE_CHAPTERS.length - 1;

/**
 * The questionnaire a new client fills in right after signing up, one chapter
 * per screen. Each chapter is saved on the way out, so closing the page and
 * signing in again resumes at the same place.
 */
export function IntakeForm({
  name,
  initialAnswers,
  initialStep,
}: {
  name: string;
  initialAnswers: IntakeAnswers;
  initialStep: number;
}) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const reduce = useReducedMotion();
  const [answers, setAnswers] = useState<IntakeAnswers>(initialAnswers);
  const [step, setStep] = useState(Math.min(initialStep, LAST));
  const [reached, setReached] = useState(Math.min(initialStep, LAST));
  const [forward, setForward] = useState(1);
  const [errors, setErrors] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const moved = useRef(false);

  const chapter = INTAKE_CHAPTERS[step];
  const Icon = ICONS[chapter.id] ?? UserRound;
  const Next = dir === "rtl" ? ArrowLeft : ArrowRight;
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const firstName = name.trim().split(/\s+/)[0] ?? name;

  // Each chapter starts at the top.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  const set = (id: string, value: string) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    setErrors((e) => (e.some((x) => id === x || id === noteKey(x)) ? e.filter((x) => id !== x && id !== noteKey(x)) : e));
  };

  /** Required or out-of-range answers in one chapter. */
  function problemsIn(i: number): string[] {
    const c = INTAKE_CHAPTERS[i];
    const { answers: clean, missing } = cleanIntake(answers, [c]);
    const invalid = c.questions
      .filter((q) => (q.type === "number" || q.type === "date") && isAsked(q, answers) && answers[q.id] && !clean[q.id])
      .map((q) => q.id);
    return [...new Set([...missing, ...invalid])];
  }

  function showProblems(i: number, ids: string[]) {
    moved.current = true;
    setErrors(ids);
    if (i !== step) {
      setForward(i > step ? 1 : -1);
      setStep(i);
    }
    const first = INTAKE_CHAPTERS[i].questions.find((q) => ids.includes(q.id))?.id;
    // Wait for the chapter to be on screen when it had to change.
    setTimeout(
      () => document.getElementById(`q-${first}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }),
      i === step ? 0 : 450,
    );
  }

  function go(to: number) {
    if (to === step) return;
    moved.current = true;
    setServerError(null);
    setErrors([]);
    setForward(to > step ? 1 : -1);
    setStep(to);
    setReached((r) => Math.max(r, to));
    // Best effort: everything is sent again on submit.
    void saveIntakeDraftAction(answers, to).catch(() => {});
  }

  function next() {
    const bad = problemsIn(step);
    if (bad.length > 0) return showProblems(step, bad);
    if (step < LAST) return go(step + 1);
    for (let i = 0; i < LAST; i++) {
      const ids = problemsIn(i);
      if (ids.length > 0) return showProblems(i, ids);
    }
    void send();
  }

  async function send() {
    setServerError(null);
    setSending(true);
    const failed = L(
      "معرفناش نبعت الاستمارة. إجاباتك لسه موجودة — اتأكد من النت وجرّب تاني.",
      "We couldn't send your answers. They're still here. Check your connection and try again.",
    );
    try {
      const res = await submitIntakeAction(answers);
      if (!res.ok) return setServerError(failed);
      const missing = res.data?.missing ?? [];
      if (missing.length > 0) {
        const i = INTAKE_CHAPTERS.findIndex((c) => c.questions.some((q) => missing.includes(q.id)));
        return showProblems(Math.max(0, i), missing);
      }
      setDone(true);
      setTimeout(() => router.refresh(), reduce ? 0 : 1600);
    } catch {
      setServerError(failed);
    } finally {
      setSending(false);
    }
  }

  const noteMissing = (id: string) => {
    const q = INTAKE_CHAPTERS.flatMap((c) => c.questions).find((x) => x.id === id);
    return !!q?.noteRequired && wantsNote(q, answers) && !answers[noteKey(id)]?.trim();
  };
  const errorFor = (id: string) =>
    errors.includes(id)
      ? noteMissing(id)
        ? L("اكتب التفاصيل عشان نكمّل", "Add the details to continue")
        : answers[id]
        ? L("القيمة دي مش مظبوطة", "That doesn't look right")
        : L("محتاجين الإجابة دي عشان نكمّل", "We need this one to continue")
      : undefined;

  if (done) {
    return (
      <div className="dark flex min-h-svh flex-col items-center justify-center bg-background px-6 text-center text-foreground" role="status">
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          <Check className="h-12 w-12" strokeWidth={3} />
        </motion.span>
        <h1 className="mt-8 text-3xl font-extrabold">{L(`تمام يا ${firstName}`, `Got it, ${firstName}`)}</h1>
        <p className="mt-2 text-muted-foreground">{L("إجاباتك وصلت للكابتن.", "Your coach has your answers.")}</p>
      </div>
    );
  }

  const num = String(step + 1).padStart(2, "0");

  return (
    <div className="dark min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[320px_1fr]">
      {/* Chapter map (desktop) */}
      <aside className="sticky top-0 hidden h-svh flex-col border-e border-white/[0.07] bg-card/40 p-7 lg:flex">
        <Logo href={null} />
        <nav aria-label={L("أقسام الاستمارة", "Chapters")} className="mt-10 flex-1 space-y-1 overflow-y-auto">
          {INTAKE_CHAPTERS.map((c, i) => {
            const I = ICONS[c.id] ?? UserRound;
            const open = i <= reached;
            const isDone = i < reached && i !== step;
            return (
              <button
                key={c.id}
                type="button"
                disabled={!open || sending}
                aria-current={i === step ? "step" : undefined}
                onClick={() => go(i)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start text-sm font-semibold transition-colors",
                  i === step ? "bg-white/[0.07]" : open ? "text-muted-foreground hover:text-foreground" : "text-muted-foreground/45",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                    i === step ? "bg-primary text-primary-foreground" : isDone ? "bg-primary/15 text-primary" : "bg-white/[0.06]",
                  )}
                >
                  {isDone ? <Check className="h-4 w-4" strokeWidth={3} /> : <I className="h-4 w-4" />}
                </span>
                {c.title[locale]}
              </button>
            );
          })}
        </nav>
        <TopActions className="justify-between pt-4" />
      </aside>

      <div className="relative flex min-h-svh min-w-0 flex-col">
        {/* Header + chapter bars (mobile / tablet) */}
        <header className="sticky top-0 z-20 bg-background/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between">
            <Logo href={null} size="sm" />
            <TopActions />
          </div>
          <div
            className="mt-3 flex gap-1.5"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={LAST + 1}
            aria-valuenow={step + 1}
            aria-label={L("التقدم في الاستمارة", "Questionnaire progress")}
          >
            {INTAKE_CHAPTERS.map((c, i) => (
              <span key={c.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <motion.span
                  className="block h-full rounded-full bg-primary"
                  initial={false}
                  animate={{ width: i <= step ? "100%" : "0%" }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                />
              </span>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 overflow-x-clip px-4 pb-8 pt-6 sm:px-6 lg:pt-14">
          <AnimatePresence mode="wait" initial={false} custom={forward}>
            <motion.div
              key={chapter.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: forward * (dir === "rtl" ? -40 : 40) }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: forward * (dir === "rtl" ? 24 : -24) }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
            >
              <div className="relative mb-7">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-5 end-0 select-none text-[7.5rem] font-black leading-none text-transparent [-webkit-text-stroke:2px_hsl(var(--primary)/0.22)] sm:text-[9rem]"
                >
                  {num}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <Icon className="h-6 w-6" />
                </span>
                <ChapterTitle focusOnMount={moved.current}>{chapter.title[locale]}</ChapterTitle>
                <p className="relative mt-2 max-w-md text-muted-foreground">
                  {step === 0 && `${L(`أهلاً يا ${firstName}.`, `Hi ${firstName}.`)} `}
                  {chapter.subtitle[locale]}
                </p>
              </div>

              <div className="space-y-3">
                <Questions chapterIndex={step} answers={answers} set={set} errorFor={errorFor} />
              </div>
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="sticky bottom-0 z-20 border-t border-white/[0.07] bg-background/90 px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto max-w-2xl">
            {(serverError || errors.length > 0) && (
              <p role="alert" className="mb-2.5 text-sm font-medium text-destructive">
                {serverError ?? L("فيه إجابات ناقصة — علّمنالك عليها.", "Some answers are missing. We marked them for you.")}
              </p>
            )}
            <div className="flex gap-2.5">
              {step > 0 && (
                <Button type="button" variant="secondary" size="lg" onClick={() => go(step - 1)} disabled={sending}>
                  <Back className="h-4 w-4" />
                  {L("رجوع", "Back")}
                </Button>
              )}
              <Button type="button" size="lg" className="flex-1 font-bold" onClick={next} disabled={sending}>
                {sending && <Loader2 className="h-4 w-4 animate-spin" />}
                {step === LAST ? L("ابعت الاستمارة للكابتن", "Send to my coach") : L("كمّل", "Continue")}
                {!sending && (step === LAST ? <Check className="h-4 w-4" /> : <Next className="h-4 w-4" />)}
              </Button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** Takes focus when a new chapter slides in, so screen readers announce it. */
function ChapterTitle({ focusOnMount, children }: { focusOnMount: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className="relative mt-4 max-w-[75%] text-3xl font-extrabold leading-tight focus:outline-none sm:text-4xl">
      {children}
    </h1>
  );
}

function Questions({
  chapterIndex,
  answers,
  set,
  errorFor,
}: {
  chapterIndex: number;
  answers: IntakeAnswers;
  set: (id: string, value: string) => void;
  errorFor: (id: string) => string | undefined;
}) {
  const asked = INTAKE_CHAPTERS[chapterIndex].questions.filter((q) => isAsked(q, answers));
  const meals = asked.filter((q) => q.type === "meal");
  const rest = asked.filter((q) => q.type !== "meal");
  const field = (q: (typeof asked)[number]) => <IntakeField key={q.id} q={q} answers={answers} set={set} error={errorFor(q.id)} />;

  return (
    <>
      {meals.length > 0 && (
        <div className="relative space-y-5 rounded-3xl border border-white/[0.06] bg-card p-4 sm:p-5">
          {/* The day, running from morning to night behind the meal icons. */}
          <span aria-hidden className="absolute bottom-10 start-[2.2rem] top-10 w-0.5 bg-gradient-to-b from-primary via-primary/40 to-white/10 sm:start-[2.45rem]" />
          {meals.map(field)}
        </div>
      )}
      {rest.map(field)}
    </>
  );
}

function TopActions({ className }: { className?: string }) {
  const { locale } = useI18n();
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <LanguageSwitcher />
      <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => signOut({ redirectTo: "/" })}>
        <LogOut className="h-4 w-4" />
        {locale === "ar" ? "خروج" : "Sign out"}
      </Button>
      <Button asChild variant="ghost" size="icon" className="text-muted-foreground">
        <Link href="/delete-account" aria-label={locale === "ar" ? "حذف الحساب" : "Delete account"} title={locale === "ar" ? "حذف الحساب" : "Delete account"}>
          <Trash2 className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}
