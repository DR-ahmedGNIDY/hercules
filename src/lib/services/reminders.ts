import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Reminder, HabitLog, type IReminder, type ReminderKind } from "@/models/Reminder";
import { User } from "@/models/User";
import { createNotification } from "@/lib/services/notifications";

export const REMINDER_TZ = "Africa/Cairo";
/** A slot stays "due" for this long, so one missed cron tick doesn't drop it. */
const DUE_WINDOW_MIN = 20;

// ─── time helpers ──────────────────────────────────────────────────────────

export interface CairoClock {
  day: string; // YYYY-MM-DD
  minutes: number; // minutes since midnight
  weekday: number; // 0=Sun
}

export function cairoClock(now: Date = new Date()): CairoClock {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: REMINDER_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    weekday,
  };
}

export const HM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const toHM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type SlotSource = Pick<IReminder, "kind" | "times" | "water">;

/** All reminder times of a day, sorted ("HH:MM"). */
export function slotsOf(r: SlotSource): string[] {
  if (r.kind === "water") {
    const w = r.water;
    if (!w || !HM_RE.test(w.start) || !HM_RE.test(w.end) || !(w.everyMinutes >= 30)) return [];
    const out: string[] = [];
    for (let m = toMin(w.start); m <= toMin(w.end); m += w.everyMinutes) out.push(toHM(m));
    return out;
  }
  return [...new Set(r.times.filter((t) => HM_RE.test(t)))].sort();
}

const activeOn = (r: Pick<IReminder, "days">, weekday: number) => !r.days?.length || r.days.includes(weekday);

// ─── DTOs ──────────────────────────────────────────────────────────────────

export interface ReminderDTO {
  id: string;
  kind: ReminderKind;
  title: string;
  dose: string;
  times: string[];
  water: { goalMl: number; cupMl: number; start: string; end: string; everyMinutes: number } | null;
  days: number[];
  active: boolean;
  createdBy: "coach" | "client";
}

function toDTO(r: IReminder): ReminderDTO {
  return {
    id: String(r._id),
    kind: r.kind,
    title: r.title,
    dose: r.dose ?? "",
    times: r.times ?? [],
    water: r.water
      ? { goalMl: r.water.goalMl, cupMl: r.water.cupMl, start: r.water.start, end: r.water.end, everyMinutes: r.water.everyMinutes }
      : null,
    days: r.days ?? [],
    active: r.active,
    createdBy: r.createdBy,
  };
}

export interface ReminderInput {
  kind: ReminderKind;
  title: string;
  dose?: string;
  times?: string[];
  water?: { goalMl: number; cupMl: number; start: string; end: string; everyMinutes: number };
  days?: number[];
  active?: boolean;
}

function toDoc(input: ReminderInput) {
  const water = input.kind === "water" ? input.water : undefined;
  return {
    kind: input.kind,
    title: input.title.trim(),
    dose: input.kind === "supplement" ? input.dose?.trim() || undefined : undefined,
    times: input.kind === "supplement" ? [...new Set(input.times ?? [])].sort() : [],
    water,
    days: [...new Set(input.days ?? [])].filter((d) => d >= 0 && d <= 6).sort(),
    active: input.active ?? true,
  };
}

// ─── CRUD ──────────────────────────────────────────────────────────────────

export async function listClientReminders(clientId: string): Promise<ReminderDTO[]> {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(clientId)) return [];
  const docs = await Reminder.find({ client: clientId }).sort({ kind: -1, createdAt: 1 }).lean();
  return docs.map((d) => toDTO(d as IReminder));
}

export async function createReminder(
  owner: { clientId: string; coachId: string; createdBy: "coach" | "client" },
  input: ReminderInput,
): Promise<string> {
  await connectToDatabase();
  const doc = await Reminder.create({
    ...toDoc(input),
    client: new Types.ObjectId(owner.clientId),
    coach: new Types.ObjectId(owner.coachId),
    createdBy: owner.createdBy,
  });
  return String(doc._id);
}

/**
 * Who may change what: the coach can edit/delete any reminder of their
 * client; the client can fully edit their own reminders, but may only switch
 * a coach-set reminder on/off.
 */
type Actor = { role: "client"; clientId: string } | { role: "coach"; coachId: string };

async function findForActor(id: string, actor: Actor) {
  if (!Types.ObjectId.isValid(id)) return null;
  const filter =
    actor.role === "client"
      ? { _id: id, client: new Types.ObjectId(actor.clientId) }
      : { _id: id, coach: new Types.ObjectId(actor.coachId) };
  return Reminder.findOne(filter);
}

export async function updateReminder(id: string, actor: Actor, input: ReminderInput) {
  await connectToDatabase();
  const r = await findForActor(id, actor);
  if (!r) return { ok: false as const, error: "NOT_FOUND" as const };
  if (actor.role === "client" && r.createdBy === "coach") return { ok: false as const, error: "COACH_OWNED" as const };
  r.set({ ...toDoc(input), lastSentKey: undefined });
  await r.save();
  return { ok: true as const, clientId: String(r.client) };
}

export async function setReminderActive(id: string, actor: Actor, active: boolean) {
  await connectToDatabase();
  const r = await findForActor(id, actor);
  if (!r) return { ok: false as const, error: "NOT_FOUND" as const };
  r.active = active;
  await r.save();
  return { ok: true as const, clientId: String(r.client) };
}

export async function deleteReminder(id: string, actor: Actor) {
  await connectToDatabase();
  const r = await findForActor(id, actor);
  if (!r) return { ok: false as const, error: "NOT_FOUND" as const };
  if (actor.role === "client" && r.createdBy === "coach") return { ok: false as const, error: "COACH_OWNED" as const };
  await r.deleteOne();
  return { ok: true as const, clientId: String(r.client) };
}

// ─── today / tracking ─────────────────────────────────────────────────────

export interface TodayHabits {
  day: string;
  water: { goalMl: number; cupMl: number; ml: number } | null;
  doses: { key: string; reminderId: string; title: string; dose: string; time: string; taken: boolean; due: boolean }[];
}

export async function getTodayHabits(clientId: string, now: Date = new Date()): Promise<TodayHabits> {
  await connectToDatabase();
  const clock = cairoClock(now);
  const empty: TodayHabits = { day: clock.day, water: null, doses: [] };
  if (!Types.ObjectId.isValid(clientId)) return empty;

  const [reminders, log] = await Promise.all([
    Reminder.find({ client: clientId, active: true }).lean(),
    HabitLog.findOne({ client: clientId, day: clock.day }).lean(),
  ]);
  const todays = (reminders as IReminder[]).filter((r) => activeOn(r, clock.weekday));
  const taken = new Set(log?.taken ?? []);

  // Several water reminders → use the biggest goal.
  const waters = todays.filter((r) => r.kind === "water" && r.water);
  const goal = waters.reduce((m, r) => Math.max(m, r.water!.goalMl), 0);
  const cup = waters.find((r) => r.water!.goalMl === goal)?.water?.cupMl ?? 250;

  const doses = todays
    .filter((r) => r.kind === "supplement")
    .flatMap((r) =>
      slotsOf(r).map((time) => {
        const key = `${String(r._id)}@${time}`;
        return { key, reminderId: String(r._id), title: r.title, dose: r.dose ?? "", time, taken: taken.has(key), due: toMin(time) <= clock.minutes };
      }),
    )
    .sort((a, b) => a.time.localeCompare(b.time));

  return { day: clock.day, water: goal ? { goalMl: goal, cupMl: cup, ml: log?.waterMl ?? 0 } : null, doses };
}

export async function addWater(clientId: string, deltaMl: number): Promise<number> {
  await connectToDatabase();
  const { day } = cairoClock();
  const client = new Types.ObjectId(clientId);
  const doc = await HabitLog.findOneAndUpdate(
    { client, day },
    { $inc: { waterMl: deltaMl }, $setOnInsert: { taken: [] } },
    { upsert: true, new: true },
  );
  if (doc.waterMl < 0) {
    doc.waterMl = 0;
    await doc.save();
  }
  return doc.waterMl;
}

export async function setDoseTaken(clientId: string, key: string, taken: boolean) {
  await connectToDatabase();
  const [reminderId] = key.split("@");
  if (!Types.ObjectId.isValid(reminderId)) return false;
  const owns = await Reminder.exists({ _id: reminderId, client: clientId });
  if (!owns) return false;
  const { day } = cairoClock();
  await HabitLog.updateOne(
    { client: new Types.ObjectId(clientId), day },
    taken ? { $addToSet: { taken: key }, $setOnInsert: { waterMl: 0 } } : { $pull: { taken: key } },
    { upsert: taken },
  );
  return true;
}

/** Last `days` days of water vs goal and doses taken vs scheduled (for the coach). */
export async function getAdherence(clientId: string, days = 7) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(clientId)) return [];
  const reminders = (await Reminder.find({ client: clientId, active: true }).lean()) as IReminder[];
  const now = Date.now();
  const out: { day: string; waterMl: number; goalMl: number; taken: number; scheduled: number }[] = [];
  const keys: { day: string; weekday: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const c = cairoClock(new Date(now - i * 86_400_000));
    keys.push({ day: c.day, weekday: c.weekday });
  }
  const logs = await HabitLog.find({ client: clientId, day: { $in: keys.map((k) => k.day) } }).lean();
  const byDay = new Map(logs.map((l) => [l.day, l]));
  for (const k of keys) {
    const todays = reminders.filter((r) => activeOn(r, k.weekday));
    const goalMl = todays.filter((r) => r.kind === "water").reduce((m, r) => Math.max(m, r.water?.goalMl ?? 0), 0);
    const scheduled = todays.filter((r) => r.kind === "supplement").reduce((n, r) => n + slotsOf(r).length, 0);
    const log = byDay.get(k.day);
    const supplementIds = new Set(todays.filter((r) => r.kind === "supplement").map((r) => String(r._id)));
    const taken = (log?.taken ?? []).filter((t) => supplementIds.has(t.split("@")[0])).length;
    out.push({ day: k.day, waterMl: log?.waterMl ?? 0, goalMl, taken, scheduled });
  }
  return out;
}

// ─── scheduler ─────────────────────────────────────────────────────────────

/**
 * Send every reminder whose slot is due now (Cairo time). Safe to call as
 * often as you like: each slot is claimed atomically via `lastSentKey`, so a
 * reminder is sent at most once per slot. Skips water when today's goal is
 * already reached and a dose the client already ticked.
 */
export async function runDueReminders(now: Date = new Date()) {
  await connectToDatabase();
  const clock = cairoClock(now);
  const reminders = (await Reminder.find({ active: true }).lean()) as IReminder[];

  const due: { r: IReminder; slot: string }[] = [];
  for (const r of reminders) {
    if (!activeOn(r, clock.weekday)) continue;
    const slot = slotsOf(r)
      .filter((s) => {
        const m = toMin(s);
        return m <= clock.minutes && clock.minutes < m + DUE_WINDOW_MIN;
      })
      .pop();
    if (slot && r.lastSentKey !== `${clock.day} ${slot}`) due.push({ r, slot });
  }
  if (!due.length) return { checked: reminders.length, sent: 0, skipped: 0 };

  const clientIds = [...new Set(due.map((d) => String(d.r.client)))];
  const [activeClients, logs] = await Promise.all([
    User.find({ _id: { $in: clientIds }, role: "client", status: "active" }).select("_id").lean(),
    HabitLog.find({ client: { $in: clientIds }, day: clock.day }).lean(),
  ]);
  const active = new Set(activeClients.map((u) => String(u._id)));
  const logOf = new Map(logs.map((l) => [String(l.client), l]));

  let sent = 0;
  let skipped = 0;
  for (const { r, slot } of due) {
    const key = `${clock.day} ${slot}`;
    // Claim the slot first — a concurrent run can't send it twice.
    const claim = await Reminder.updateOne({ _id: r._id, lastSentKey: { $ne: key } }, { $set: { lastSentKey: key } });
    if (claim.modifiedCount !== 1) continue;

    const clientId = String(r.client);
    const log = logOf.get(clientId);
    if (!active.has(clientId)) { skipped++; continue; }

    if (r.kind === "water") {
      const ml = log?.waterMl ?? 0;
      const goal = r.water?.goalMl ?? 0;
      if (goal && ml >= goal) { skipped++; continue; }
      await createNotification({
        recipient: clientId,
        type: "health_reminder",
        titleAr: "💧 وقت تشرب مياه",
        titleEn: "💧 Time to drink water",
        bodyAr: goal ? `شربت ${ml} من ${goal} مل النهارده — اشرب كوباية دلوقتي.` : "اشرب كوباية مياه دلوقتي.",
        bodyEn: goal ? `${ml} of ${goal} ml today — have a glass now.` : "Have a glass of water now.",
        link: "/client/reminders",
        idempotencyKey: `reminder:${String(r._id)}:${key}`,
      });
    } else {
      if (log?.taken?.includes(`${String(r._id)}@${slot}`)) { skipped++; continue; }
      await createNotification({
        recipient: clientId,
        type: "health_reminder",
        titleAr: `💊 ميعاد ${r.title}`,
        titleEn: `💊 Time for ${r.title}`,
        bodyAr: r.dose ? `الجرعة: ${r.dose}` : "متنساش تاخده ✓",
        bodyEn: r.dose ? `Dose: ${r.dose}` : "Don't forget to take it ✓",
        link: "/client/reminders",
        idempotencyKey: `reminder:${String(r._id)}:${key}`,
      });
    }
    sent++;
  }
  return { checked: reminders.length, sent, skipped };
}

// ─── device schedule (Android app local notifications) ────────────────────

/** UTC instant of a Cairo wall-clock time ("YYYY-MM-DD", "HH:MM"), DST-safe. */
export function cairoInstant(day: string, hm: string): Date {
  const [y, mo, d] = day.split("-").map(Number);
  const naive = Date.UTC(y, mo - 1, d, Number(hm.slice(0, 2)), Number(hm.slice(3, 5)));
  let t = naive - 2 * 3_600_000;
  for (let i = 0; i < 2; i++) {
    const c = cairoClock(new Date(t));
    const [cy, cm, cd] = c.day.split("-").map(Number);
    const asUtc = Date.UTC(cy, cm - 1, cd, Math.floor(c.minutes / 60), c.minutes % 60);
    t = naive - (asUtc - t);
  }
  return new Date(t);
}

export interface ScheduledNotice {
  at: string; // ISO instant
  kind: ReminderKind;
  title: string;
  body: string;
}

/**
 * Upcoming reminder notifications for the next `days` days, ready for the
 * phone to schedule locally. Today's water slots are dropped once the goal is
 * reached, and doses already ticked today are skipped.
 */
export async function getUpcomingSchedule(
  clientId: string,
  now: Date = new Date(),
  days = 7,
  max = 120,
  locale: "ar" | "en" = "en",
): Promise<ScheduledNotice[]> {
  const ar = locale === "ar";
  await connectToDatabase();
  if (!Types.ObjectId.isValid(clientId)) return [];
  const today = cairoClock(now);
  const [reminders, log] = await Promise.all([
    Reminder.find({ client: clientId, active: true }).lean() as Promise<IReminder[]>,
    HabitLog.findOne({ client: clientId, day: today.day }).lean(),
  ]);
  const taken = new Set(log?.taken ?? []);
  const out: ScheduledNotice[] = [];

  for (let i = 0; i < days; i++) {
    const c = cairoClock(new Date(now.getTime() + i * 86_400_000));
    const isToday = c.day === today.day;
    for (const r of reminders) {
      if (!activeOn(r, c.weekday)) continue;
      if (isToday && r.kind === "water" && r.water && (log?.waterMl ?? 0) >= r.water.goalMl) continue;
      for (const slot of slotsOf(r)) {
        const at = cairoInstant(c.day, slot);
        if (at.getTime() <= now.getTime()) continue;
        if (isToday && r.kind === "supplement" && taken.has(`${String(r._id)}@${slot}`)) continue;
        out.push(
          r.kind === "water"
            ? {
                at: at.toISOString(),
                kind: "water",
                title: ar ? "💧 وقت تشرب مياه" : "💧 Time to drink water",
                body: ar
                  ? r.water ? `اشرب كوباية دلوقتي — هدفك النهارده ${r.water.goalMl / 1000} لتر.` : "اشرب كوباية مياه دلوقتي."
                  : r.water ? `Have a glass now — today's goal is ${r.water.goalMl / 1000} L.` : "Have a glass of water now.",
              }
            : {
                at: at.toISOString(),
                kind: "supplement",
                title: ar ? `💊 ميعاد ${r.title}` : `💊 Time for ${r.title}`,
                body: ar ? (r.dose ? `الجرعة: ${r.dose}` : "متنساش تاخده ✓") : r.dose ? `Dose: ${r.dose}` : "Don't forget to take it ✓",
              },
        );
      }
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at)).slice(0, max);
}
