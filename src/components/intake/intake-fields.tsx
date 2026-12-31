"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Coffee, Cookie, Minus, Moon, Plus, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { FREQUENCY, ageFrom, noteKey, optionsOf, splitMulti, toggleMulti, wantsNote, type IntakeAnswers, type IntakeQuestion } from "@/config/intake-form";
import { cn } from "@/lib/utils";

const FIELD =
  "w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base text-foreground transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-muted-foreground/60 hover:border-white/20 focus:border-primary/60 focus:bg-white/[0.06] focus:outline-none focus:ring-4 focus:ring-primary/15 [color-scheme:dark]";

const MEAL_ICONS: Record<string, LucideIcon> = { meal1: Sunrise, meal2: Coffee, meal3: Sun, meal4: Cookie, meal5: Moon };

type Set = (id: string, value: string) => void;

/** One question: label, the control that fits its type, and its optional detail. */
export function IntakeField({
  q,
  answers,
  set,
  error,
}: {
  q: IntakeQuestion;
  answers: IntakeAnswers;
  set: Set;
  error?: string;
}) {
  const { locale } = useI18n();
  const value = answers[q.id] ?? "";
  const labelId = `q-${q.id}-label`;
  const isMeal = q.type === "meal";
  const typed = q.type === "text" || q.type === "area" || isMeal;
  const MealIcon = MEAL_ICONS[q.id] ?? Sun;

  const label = (
    <span className="flex items-baseline gap-1.5">
      {q.label[locale]}
      {q.required && <span className="text-primary" aria-hidden>*</span>}
    </span>
  );

  return (
    <div
      id={`q-${q.id}`}
      className={cn(
        "scroll-mt-28",
        isMeal ? "relative ps-14" : "rounded-3xl border bg-card p-4 transition-colors sm:p-5",
        !isMeal && (error ? "border-destructive/60" : value ? "border-primary/25" : "border-white/[0.06]"),
      )}
    >
      {isMeal && (
        <span
          aria-hidden
          className={cn(
            "absolute start-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border transition-colors",
            value ? "border-primary bg-primary text-primary-foreground" : "border-white/15 bg-card text-muted-foreground",
          )}
        >
          <MealIcon className="h-[18px] w-[18px]" />
        </span>
      )}

      {typed ? (
        <label htmlFor={`f-${q.id}`} className="mb-2.5 block font-semibold leading-snug">{label}</label>
      ) : (
        <div id={labelId} className="mb-3 font-semibold leading-snug">{label}</div>
      )}

      {q.type === "text" && (
        <input
          id={`f-${q.id}`}
          className={cn(FIELD, "h-12")}
          value={value}
          maxLength={1000}
          aria-invalid={!!error}
          inputMode={q.id === "email" ? "email" : undefined}
          dir={q.id === "email" ? "ltr" : undefined}
          placeholder={q.placeholder?.[locale]}
          onChange={(e) => set(q.id, e.target.value)}
        />
      )}
      {(q.type === "area" || isMeal) && (
        <textarea
          id={`f-${q.id}`}
          className={cn(FIELD, "resize-none py-3 [field-sizing:content]", isMeal ? "min-h-[52px]" : "min-h-[104px]")}
          rows={isMeal ? 1 : 3}
          value={value}
          maxLength={1000}
          placeholder={q.placeholder?.[locale]}
          onChange={(e) => set(q.id, e.target.value)}
        />
      )}
      {q.type === "date" &&
        (q.id === "birthDate" ? (
          <BirthDate value={value} onChange={(v) => set(q.id, v)} labelId={labelId} />
        ) : (
          <input
            type="date"
            aria-labelledby={labelId}
            className={cn(FIELD, "h-12")}
            value={value}
            onChange={(e) => set(q.id, e.target.value)}
          />
        ))}
      {q.type === "number" && <NumberDial q={q} value={value} onChange={(v) => set(q.id, v)} labelId={labelId} />}
      {q.type === "freq" && <FreqMeter value={value} onChange={(v) => set(q.id, v)} labelId={labelId} />}
      {(q.type === "choice" || q.type === "yesno" || q.type === "multi") && (
        <div
          role={q.type === "multi" ? "group" : "radiogroup"}
          aria-labelledby={labelId}
          className={cn("grid gap-2", q.type === "yesno" || optionsOf(q).length !== 3 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3")}
        >
          {optionsOf(q).map((opt) => {
            const multi = q.type === "multi";
            const active = splitMulti(value).includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role={multi ? "checkbox" : "radio"}
                aria-checked={active}
                onClick={() => set(q.id, multi ? toggleMulti(value, opt.value) : active && !q.required ? "" : opt.value)}
                className={cn(
                  "press flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-sm font-semibold leading-tight transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]",
                )}
              >
                {active && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
                {opt.label[locale]}
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence initial={false}>
        {q.note && wantsNote(q, answers) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            // Room for the input's focus ring, which overflow-hidden would clip.
            className="-mx-1 overflow-hidden px-1"
          >
            <input
              aria-label={`${q.label[locale]} — ${q.note[locale]}`}
              className={cn(FIELD, "mb-1 mt-3 h-12")}
              value={answers[noteKey(q.id)] ?? ""}
              maxLength={1000}
              placeholder={q.note[locale]}
              onChange={(e) => set(noteKey(q.id), e.target.value)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {error && <p role="alert" className="mt-2.5 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}

/** Day / month / year selects: far quicker than scrolling a calendar back 25 years. */
function BirthDate({ value, onChange, labelId }: { value: string; onChange: (v: string) => void; labelId: string }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [parts, setParts] = useState(() => {
    const [y = "", m = "", d = ""] = value.split("-");
    return { y, m, d };
  });
  const year = new Date().getFullYear();
  const age = ageFrom(value);
  const complete = parts.y && parts.m && parts.d;

  function update(next: typeof parts) {
    setParts(next);
    onChange(next.y && next.m && next.d ? `${next.y}-${next.m}-${next.d}` : "");
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  const select = cn(FIELD, "h-12 appearance-none px-2 text-center [&>option]:bg-card");

  return (
    <div role="group" aria-labelledby={labelId}>
      <div className="grid grid-cols-[1fr_1.5fr_1.2fr] gap-2">
        <select className={select} aria-label={L("اليوم", "Day")} value={parts.d} onChange={(e) => update({ ...parts, d: e.target.value })}>
          <option value="">{L("اليوم", "Day")}</option>
          {Array.from({ length: 31 }, (_, i) => <option key={i} value={pad(i + 1)}>{i + 1}</option>)}
        </select>
        <select className={select} aria-label={L("الشهر", "Month")} value={parts.m} onChange={(e) => update({ ...parts, m: e.target.value })}>
          <option value="">{L("الشهر", "Month")}</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={pad(i + 1)}>
              {new Date(2000, i, 1).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB", { month: "long" })}
            </option>
          ))}
        </select>
        <select className={select} aria-label={L("السنة", "Year")} value={parts.y} onChange={(e) => update({ ...parts, y: e.target.value })}>
          <option value="">{L("السنة", "Year")}</option>
          {Array.from({ length: 81 }, (_, i) => <option key={i} value={year - 10 - i}>{year - 10 - i}</option>)}
        </select>
      </div>
      {complete && (
        <p className={cn("mt-2.5 text-sm", age === null ? "text-destructive" : "text-muted-foreground")}>
          {age === null ? (
            L("التاريخ ده مش موجود", "That date doesn't exist")
          ) : (
            <>{L("عمرك", "You are")} <b className="text-primary">{age}</b> {L("سنة", "years old")}</>
          )}
        </p>
      )}
    </div>
  );
}

/** A big readout over a slider, with fine −/+ steps. Empty until touched. */
function NumberDial({ q, value, onChange, labelId }: { q: IntakeQuestion; value: string; onChange: (v: string) => void; labelId: string }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [min, max, step] = [q.min ?? 0, q.max ?? 100, q.step ?? 1];
  const n = value === "" ? NaN : Number(value);
  const at = Number.isFinite(n) ? n : q.start ?? min;
  const pct = Math.min(100, Math.max(0, ((at - min) / (max - min)) * 100));
  const nudge = (d: number) => onChange(String(Math.min(max, Math.max(min, at + d))));
  const btn =
    "press flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] hover:border-white/25";

  return (
    <div dir="ltr">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={btn} onClick={() => nudge(-step)} aria-label={L("قلّل", "Decrease")}>
          <Minus className="h-5 w-5" />
        </button>
        <div className="flex items-baseline justify-center gap-1.5">
          <input
            aria-labelledby={labelId}
            inputMode="decimal"
            value={value}
            placeholder="—"
            // Accept Arabic digits and a comma, as typed on Arabic keyboards.
            onChange={(e) =>
              onChange(
                e.target.value
                  .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
                  .replace(/[,٫]/g, ".")
                  .replace(/[^0-9.]/g, "")
                  .slice(0, 6),
              )
            }
            style={{ width: `${Math.max(2, value.length || 1) + 0.4}ch` }}
            className="bg-transparent text-center text-5xl font-extrabold tabular-nums tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
          />
          <span className="text-sm font-semibold text-muted-foreground">{q.unit?.[locale]}</span>
        </div>
        <button type="button" className={btn} onClick={() => nudge(step)} aria-label={L("زوّد", "Increase")}>
          <Plus className="h-5 w-5" />
        </button>
      </div>

      <div className="relative mt-4 h-10">
        {/* Ruler ticks behind the slider; the part already covered turns yellow. */}
        <div aria-hidden className="absolute inset-0 flex items-center justify-between px-2.5">
          {Array.from({ length: 41 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "w-0.5 rounded-full transition-colors",
                i % 5 === 0 ? "h-7" : "h-3.5",
                Number.isFinite(n) && (i / 40) * 100 <= pct ? "bg-primary" : "bg-white/15",
              )}
            />
          ))}
        </div>
        <input
          type="range"
          aria-labelledby={labelId}
          min={min}
          max={max}
          step={step}
          value={at}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-grab touch-pan-y appearance-none bg-transparent focus:outline-none [&::-moz-range-thumb]:h-9 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-card [&::-moz-range-thumb]:bg-primary [&::-webkit-slider-thumb]:h-10 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-card [&::-webkit-slider-thumb]:bg-primary focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-primary/40"
        />
      </div>
    </div>
  );
}

/** Five rising bars, never → several times a day. */
function FreqMeter({ value, onChange, labelId }: { value: string; onChange: (v: string) => void; labelId: string }) {
  const { locale } = useI18n();
  const at = FREQUENCY.findIndex((f) => f.value === value);
  return (
    <div className="flex items-end gap-4">
      <div role="radiogroup" aria-labelledby={labelId} className="flex shrink-0 items-end gap-1.5">
        {FREQUENCY.map((f, i) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={i === at}
            aria-label={f.label[locale]}
            onClick={() => onChange(i === at ? "" : f.value)}
            // The whole column is the tap target, not just the visible bar.
            className="group flex h-14 w-9 items-end rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:w-10"
          >
            <span
              className={cn(
                "w-full rounded-lg transition-colors duration-200",
                at === 0 && i === 0
                  ? "bg-foreground/70"
                  : at > 0 && i <= at
                    ? "bg-primary"
                    : "bg-white/10 group-hover:bg-white/25",
              )}
              style={{ height: `${20 + i * 20}%` }}
            />
          </button>
        ))}
      </div>
      <span className={cn("min-w-0 flex-1 text-sm leading-snug", at < 0 ? "text-muted-foreground/70" : "font-semibold")}>
        {at < 0 ? (locale === "ar" ? "اختار عمود" : "Tap a bar") : FREQUENCY[at].label[locale]}
      </span>
    </div>
  );
}
