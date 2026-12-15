"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Droplets, Minus, Pill, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import type { TodayHabits } from "@/lib/services/reminders";
import { addWaterAction, setDoseTakenAction } from "@/lib/actions/reminders";
import { fmtTime } from "./reminders-manager";
import { notifyRemindersChanged } from "@/components/providers/native-reminders";

/** Today's water counter + vitamin checklist. Renders nothing when the client has no reminders. */
export function TodayHabitsCard({ today, showManageLink }: { today: TodayHabits; showManageLink?: boolean }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [, start] = useTransition();
  const [ml, addMl] = useOptimistic(today.water?.ml ?? 0, (s, d: number) => Math.max(0, s + d));
  const [taken, setTaken] = useOptimistic(
    new Set(today.doses.filter((d) => d.taken).map((d) => d.key)),
    (s, p: { key: string; on: boolean }) => {
      const n = new Set(s);
      if (p.on) n.add(p.key);
      else n.delete(p.key);
      return n;
    },
  );

  if (!today.water && today.doses.length === 0) return null;

  const water = (delta: number) =>
    start(async () => {
      addMl(delta);
      const res = await addWaterAction(delta);
      if (!res.ok) toast.error(res.error);
      else notifyRemindersChanged();
      router.refresh();
    });
  const dose = (key: string, on: boolean) =>
    start(async () => {
      setTaken({ key, on });
      const res = await setDoseTakenAction(key, on);
      if (!res.ok) toast.error(res.error);
      else notifyRemindersChanged();
      router.refresh();
    });

  const goal = today.water?.goalMl ?? 0;
  const pct = goal ? Math.min(100, (ml / goal) * 100) : 0;
  const cup = today.water?.cupMl ?? 250;

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{L("مياه وفيتامينات النهارده", "Today's water & vitamins")}</h3>
          {showManageLink && <Link href="/client/reminders" className="text-xs text-primary hover:underline">{L("التذكيرات", "Reminders")}</Link>}
        </div>

        {today.water && (
          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-sky-500" />
                <span className="text-2xl font-bold" dir="ltr">{+(ml / 1000).toFixed(2)}</span>
                <span className="text-sm text-muted-foreground" dir="ltr">/ {goal / 1000} L</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="icon" variant="outline" className="h-9 w-9" aria-label={L("شيل كوباية", "Remove a glass")} disabled={ml <= 0} onClick={() => water(-cup)}><Minus className="h-4 w-4" /></Button>
                <Button size="sm" className="h-9 bg-sky-500 text-white hover:bg-sky-600" onClick={() => water(cup)}><Plus className="h-4 w-4" />{L(`كوباية ${cup} مل`, `${cup} ml glass`)}</Button>
              </div>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-sky-500/15">
              <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-muted-foreground">
              {ml >= goal ? L("🎉 خلّصت هدف المياه النهارده!", "🎉 Water goal reached today!") : L(`فاضلك ${Math.ceil((goal - ml) / cup)} كوباية`, `${Math.ceil((goal - ml) / cup)} glasses to go`)}
            </p>
          </div>
        )}

        {today.doses.length > 0 && (
          <ul className="space-y-1.5">
            {today.doses.map((d) => {
              const on = taken.has(d.key);
              return (
                <li key={d.key}>
                  <button
                    type="button"
                    onClick={() => dose(d.key, !on)}
                    className={cn("flex w-full items-center gap-3 rounded-lg border p-2.5 text-start transition", on ? "border-success/40 bg-success/10" : "border-border hover:bg-muted/50")}
                  >
                    <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", on ? "border-success bg-success text-white" : "border-muted-foreground/40")}>
                      {on && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <Pill className="h-4 w-4 shrink-0 text-amber-500" />
                    <span className={cn("min-w-0 flex-1 truncate text-sm", on && "text-muted-foreground line-through")}>
                      {d.title}{d.dose ? ` — ${d.dose}` : ""}
                    </span>
                    <span className={cn("shrink-0 text-xs", !on && d.due ? "font-semibold text-amber-600" : "text-muted-foreground")}>{fmtTime(d.time, locale)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
