"use client";

import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { INTAKE_CHAPTERS, isAlert, noteKey, optionsOf, splitMulti, type IntakeAnswers as Answers, type IntakeQuestion } from "@/config/intake-form";
import { cn } from "@/lib/utils";

/** Coach's read-only view of a questionnaire: things to watch first, then every answer. */
export function IntakeAnswers({ answers, className, alertsOnly }: { answers: Answers; className?: string; alertsOnly?: boolean }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);

  function text(q: IntakeQuestion): string {
    const v = answers[q.id];
    const picked = optionsOf(q).filter((x) => splitMulti(v).includes(x.value));
    const main = picked.map((x) => x.label[locale]).join(L("، ", ", ")) || (q.unit ? `${v} ${q.unit[locale]}` : v);
    const note = answers[noteKey(q.id)];
    return note ? `${main} — ${note}` : main;
  }

  const alerts = INTAKE_CHAPTERS.flatMap((c) => c.questions).filter((q) => isAlert(q, answers));

  return (
    <div className={cn("space-y-4", className)}>
      {alerts.length > 0 && (
        <section className="rounded-2xl border border-warning/30 bg-warning/10 p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-warning" />
            {L("خد بالك من", "Watch out for")}
          </h3>
          <ul className="mt-2.5 space-y-2 text-sm">
            {alerts.map((q) => (
              <li key={q.id} className="break-words">
                <span className="text-muted-foreground">{q.label[locale]}</span>{" "}
                <span className="font-semibold">{text(q)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!alertsOnly && INTAKE_CHAPTERS.map((c) => {
        const answered = c.questions.filter((q) => answers[q.id]);
        if (answered.length === 0) return null;
        return (
          <section key={c.id} className="rounded-2xl bg-muted/50 p-4">
            <h3 className="font-semibold">{c.title[locale]}</h3>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {answered.map((q) => (
                <div key={q.id} className={cn("min-w-0", (q.type === "area" || q.type === "meal") && "sm:col-span-2")}>
                  <dt className="text-xs text-muted-foreground">{q.label[locale]}</dt>
                  <dd className="mt-0.5 whitespace-pre-line break-words font-medium"><bdi>{text(q)}</bdi></dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
