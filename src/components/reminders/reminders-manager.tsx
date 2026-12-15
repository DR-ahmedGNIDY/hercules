"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Droplets, Loader2, Pencil, Pill, Plus, Trash2, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import { notifyRemindersChanged } from "@/components/providers/native-reminders";
import type { ReminderDTO, ReminderInput } from "@/lib/services/reminders";
import {
  saveMyReminderAction,
  toggleMyReminderAction,
  deleteMyReminderAction,
  saveClientReminderAction,
  toggleClientReminderAction,
  deleteClientReminderAction,
} from "@/lib/actions/reminders";

type Mode = { as: "client" } | { as: "coach"; clientId: string };

const DAY_AR = ["الحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
const DAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "21:30" → "9:30 م" / "9:30 PM" */
export function fmtTime(hm: string, locale: string) {
  const [h, m] = hm.split(":").map(Number);
  const h12 = h % 12 || 12;
  const pm = h >= 12;
  return locale === "ar" ? `${h12}:${String(m).padStart(2, "0")} ${pm ? "م" : "ص"}` : `${h12}:${String(m).padStart(2, "0")} ${pm ? "PM" : "AM"}`;
}

export function RemindersManager({ reminders, mode }: { reminders: ReminderDTO[]; mode: Mode }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<{ id: string | null; init: ReminderInput } | null>(null);
  const days = locale === "ar" ? DAY_AR : DAY_EN;

  const canEdit = (r: ReminderDTO) => mode.as === "coach" || r.createdBy === "client";

  function toggle(r: ReminderDTO) {
    start(async () => {
      const res = mode.as === "coach" ? await toggleClientReminderAction(r.id, !r.active) : await toggleMyReminderAction(r.id, !r.active);
      if (!res.ok) toast.error(res.error);
      else notifyRemindersChanged();
      router.refresh();
    });
  }
  function remove(r: ReminderDTO) {
    if (!window.confirm(L(`تمسح تذكير "${r.title}"؟`, `Delete "${r.title}"?`))) return;
    start(async () => {
      const res = mode.as === "coach" ? await deleteClientReminderAction(r.id) : await deleteMyReminderAction(r.id);
      if (!res.ok) toast.error(res.error);
      else notifyRemindersChanged();
      router.refresh();
    });
  }

  const newWater = (): ReminderInput => ({ kind: "water", title: L("شرب المياه", "Drink water"), water: { goalMl: 3000, cupMl: 250, start: "09:00", end: "23:00", everyMinutes: 120 }, days: [] });
  const newSupp = (): ReminderInput => ({ kind: "supplement", title: "", dose: "", times: ["09:00"], days: [] });

  const summary = (r: ReminderDTO) => {
    const d = r.days.length && r.days.length < 7 ? r.days.map((x) => days[x]).join("، ") : L("كل يوم", "Every day");
    if (r.kind === "water" && r.water) {
      const every = r.water.everyMinutes % 60 === 0 ? L(`كل ${r.water.everyMinutes / 60} ساعة`, `every ${r.water.everyMinutes / 60}h`) : L(`كل ${r.water.everyMinutes} دقيقة`, `every ${r.water.everyMinutes} min`);
      return `${L("الهدف", "Goal")} ${r.water.goalMl / 1000} ${L("لتر", "L")} · ${every} · ${fmtTime(r.water.start, locale)} – ${fmtTime(r.water.end, locale)} · ${d}`;
    }
    return `${r.times.map((t) => fmtTime(t, locale)).join("، ")} · ${d}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setEditing({ id: null, init: newWater() })}><Droplets className="h-4 w-4" />{L("تذكير مياه", "Water reminder")}</Button>
        <Button size="sm" variant="outline" onClick={() => setEditing({ id: null, init: newSupp() })}><Pill className="h-4 w-4" />{L("فيتامين أو مكمّل", "Vitamin / supplement")}</Button>
      </div>

      {reminders.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <BellRing className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium">{L("مفيش تذكيرات لسه", "No reminders yet")}</p>
          <p className="text-sm text-muted-foreground">{L("ضيف تذكير مياه أو فيتامين، والإشعار هيوصل في ميعاده.", "Add a water or vitamin reminder — notifications arrive on time.")}</p>
        </CardContent></Card>
      ) : (
        reminders.map((r) => (
          <Card key={r.id} className={cn(!r.active && "opacity-60")}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", r.kind === "water" ? "bg-sky-500/15 text-sky-500" : "bg-amber-500/15 text-amber-500")}>
                {r.kind === "water" ? <Droplets className="h-5 w-5" /> : <Pill className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{r.title}</p>
                  {r.dose && <span className="text-sm text-muted-foreground">({r.dose})</span>}
                  {r.createdBy === "coach" && <Badge variant="secondary" className="text-[10px]">{L("من الكابتن", "From coach")}</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{summary(r)}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={r.active}
                aria-label={L("تشغيل/إيقاف", "On/off")}
                disabled={pending}
                onClick={() => toggle(r)}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition", r.active ? "bg-primary" : "bg-muted-foreground/30")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", r.active ? "start-[1.375rem]" : "start-0.5")} />
              </button>
              {canEdit(r) && (
                <>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={L("تعديل", "Edit")} onClick={() => setEditing({ id: r.id, init: { kind: r.kind, title: r.title, dose: r.dose, times: r.times, water: r.water ?? undefined, days: r.days, active: r.active } })}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={L("مسح", "Delete")} disabled={pending} onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button>
                </>
              )}
            </CardContent>
          </Card>
        ))
      )}

      {editing && (
        <ReminderDialog
          key={editing.id ?? "new"}
          init={editing.init}
          isNew={!editing.id}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            const res = mode.as === "coach" ? await saveClientReminderAction(mode.clientId, editing.id, input) : await saveMyReminderAction(editing.id, input);
            if (!res.ok) { toast.error(res.error); return; }
            toast.success(L("اتحفظ التذكير", "Reminder saved"));
            notifyRemindersChanged();
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function ReminderDialog({ init, isNew, onClose, onSave }: { init: ReminderInput; isNew: boolean; onClose: () => void; onSave: (v: ReminderInput) => Promise<void> }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [v, setV] = useState<ReminderInput>(init);
  const [saving, start] = useTransition();
  const days = locale === "ar" ? DAY_AR : DAY_EN;
  const water = v.water ?? { goalMl: 3000, cupMl: 250, start: "09:00", end: "23:00", everyMinutes: 120 };
  const setW = (p: Partial<typeof water>) => setV((s) => ({ ...s, water: { ...water, ...p } }));
  const times = v.times ?? [];

  const valid =
    v.title.trim().length > 0 &&
    (v.kind === "water" ? water.start < water.end && water.goalMl >= 250 : times.length > 0 && times.every((t) => /^\d\d:\d\d$/.test(t)));

  const toggleDay = (d: number) =>
    setV((s) => {
      const cur = s.days?.length ? s.days : [0, 1, 2, 3, 4, 5, 6];
      const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d];
      return { ...s, days: next.length === 7 || next.length === 0 ? [] : next.sort() };
    });
  const dayOn = (d: number) => !v.days?.length || v.days.includes(d);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {v.kind === "water" ? <Droplets className="h-5 w-5 text-sky-500" /> : <Pill className="h-5 w-5 text-amber-500" />}
            {isNew ? (v.kind === "water" ? L("تذكير مياه جديد", "New water reminder") : L("فيتامين أو مكمّل جديد", "New vitamin / supplement")) : L("تعديل التذكير", "Edit reminder")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {v.kind === "supplement" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5 sm:col-span-1">
                <Label>{L("الاسم", "Name")}</Label>
                <Input value={v.title} onChange={(e) => setV((s) => ({ ...s, title: e.target.value }))} placeholder={L("فيتامين D", "Vitamin D")} maxLength={80} />
              </div>
              <div className="col-span-2 space-y-1.5 sm:col-span-1">
                <Label>{L("الجرعة (اختياري)", "Dose (optional)")}</Label>
                <Input value={v.dose ?? ""} onChange={(e) => setV((s) => ({ ...s, dose: e.target.value }))} placeholder={L("كبسولة بعد الأكل", "1 capsule after meal")} maxLength={80} />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>{L("المواعيد", "Times")}</Label>
                <div className="flex flex-wrap gap-2">
                  {times.map((t, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <Input type="time" value={t} onChange={(e) => setV((s) => ({ ...s, times: times.map((x, j) => (j === i ? e.target.value : x)) }))} className="w-32" dir="ltr" />
                      {times.length > 1 && (
                        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={L("شيل", "Remove")} onClick={() => setV((s) => ({ ...s, times: times.filter((_, j) => j !== i) }))}><X className="h-4 w-4" /></Button>
                      )}
                    </div>
                  ))}
                  {times.length < 8 && (
                    <Button size="sm" variant="outline" onClick={() => setV((s) => ({ ...s, times: [...times, "21:00"] }))}><Plus className="h-4 w-4" />{L("ميعاد", "Time")}</Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>{L("الهدف اليومي", "Daily goal")}</Label>
                <div className="flex flex-wrap gap-2">
                  {[2000, 2500, 3000, 3500, 4000].map((ml) => (
                    <button key={ml} type="button" onClick={() => setW({ goalMl: ml })} className={cn("rounded-full border px-3 py-1 text-sm", water.goalMl === ml ? "border-sky-500 bg-sky-500/15 font-semibold text-sky-600 dark:text-sky-400" : "border-border")}>
                      {ml / 1000} {L("لتر", "L")}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{L("من الساعة", "From")}</Label>
                <Input type="time" value={water.start} onChange={(e) => setW({ start: e.target.value })} dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>{L("لحد الساعة", "Until")}</Label>
                <Input type="time" value={water.end} onChange={(e) => setW({ end: e.target.value })} dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>{L("فكّرني كل", "Remind every")}</Label>
                <select value={water.everyMinutes} onChange={(e) => setW({ everyMinutes: Number(e.target.value) })} className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm">
                  {[60, 90, 120, 180, 240].map((m) => (
                    <option key={m} value={m}>{m % 60 === 0 ? L(`${m / 60} ساعة`, `${m / 60} h`) : L(`ساعة ونص`, `1.5 h`)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{L("حجم الكوباية (مل)", "Glass size (ml)")}</Label>
                <select value={water.cupMl} onChange={(e) => setW({ cupMl: Number(e.target.value) })} className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm" dir="ltr">
                  {[200, 250, 300, 500].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              {water.start >= water.end && <p className="col-span-2 text-xs text-destructive">{L("ساعة البداية لازم تكون قبل النهاية.", "Start must be before end.")}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{L("الأيام", "Days")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {days.map((d, i) => (
                <button key={i} type="button" onClick={() => toggleDay(i)} className={cn("rounded-full border px-2.5 py-1 text-xs", dayOn(i) ? "border-primary bg-primary/15 font-semibold" : "border-border text-muted-foreground")}>
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{L("إلغاء", "Cancel")}</Button>
          <Button disabled={!valid || saving} onClick={() => start(() => onSave({ ...v, water: v.kind === "water" ? water : undefined }))}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}{L("حفظ", "Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
