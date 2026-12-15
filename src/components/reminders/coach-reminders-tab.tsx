"use client";

import { Droplets, Pill } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import type { ReminderDTO } from "@/lib/services/reminders";
import { RemindersManager } from "./reminders-manager";

export interface AdherenceDay {
  day: string;
  waterMl: number;
  goalMl: number;
  taken: number;
  scheduled: number;
}

/** Coach view of a client's reminders + the last 7 days of adherence. */
export function CoachRemindersTab({
  clientId,
  reminders,
  adherence,
  canWrite,
}: {
  clientId: string;
  reminders: ReminderDTO[];
  adherence: AdherenceDay[];
  canWrite: boolean;
}) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const hasWater = adherence.some((d) => d.goalMl > 0);
  const hasDoses = adherence.some((d) => d.scheduled > 0);
  const dayLabel = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-EG" : "en", { weekday: "short" });

  return (
    <div className="space-y-4">
      {(hasWater || hasDoses) && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{L("الالتزام آخر 7 أيام", "Last 7 days")}</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 text-center">
              {adherence.map((d) => {
                const wPct = d.goalMl ? Math.min(100, (d.waterMl / d.goalMl) * 100) : 0;
                const allTaken = d.scheduled > 0 && d.taken >= d.scheduled;
                return (
                  <div key={d.day} className="space-y-1.5">
                    <p className="text-[11px] text-muted-foreground">{dayLabel(d.day)}</p>
                    {hasWater && (
                      <div className="mx-auto flex h-16 w-5 items-end overflow-hidden rounded-full bg-sky-500/15" title={`${d.waterMl} / ${d.goalMl} ml`}>
                        <div className="w-full rounded-full bg-sky-500" style={{ height: `${wPct}%` }} />
                      </div>
                    )}
                    {hasDoses && (
                      <p className={cn("text-[11px] font-semibold", d.scheduled === 0 ? "text-muted-foreground" : allTaken ? "text-success" : "text-amber-600")} dir="ltr">
                        {d.scheduled ? `${d.taken}/${d.scheduled}` : "—"}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
              {hasWater && <span className="flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-sky-500" />{L("المياه من الهدف", "Water vs goal")}</span>}
              {hasDoses && <span className="flex items-center gap-1"><Pill className="h-3.5 w-3.5 text-amber-500" />{L("الجرعات اللي اتاخدت", "Doses taken")}</span>}
            </div>
          </CardContent>
        </Card>
      )}

      {canWrite ? (
        <RemindersManager reminders={reminders} mode={{ as: "coach", clientId }} />
      ) : (
        <p className="text-sm text-muted-foreground">{L("عرض فقط.", "Read-only.")}</p>
      )}
    </div>
  );
}
