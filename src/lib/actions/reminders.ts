"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { getClientWriteCtx, getCoachAreaWriteCtxFor } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";
import { canManageClients } from "@/lib/permissions/team";
import { getOwnCoachId } from "@/lib/services/client-self";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import {
  HM_RE,
  addWater,
  createReminder,
  deleteReminder,
  setDoseTaken,
  setReminderActive,
  updateReminder,
  type ReminderInput,
} from "@/lib/services/reminders";

const hm = z.string().regex(HM_RE);
const reminderSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("water"),
    title: z.string().trim().min(1).max(80),
    water: z
      .object({
        goalMl: z.number().int().min(250).max(10000),
        cupMl: z.number().int().min(50).max(2000),
        start: hm,
        end: hm,
        everyMinutes: z.number().int().min(30).max(480),
      })
      .refine((w) => w.start < w.end, { message: "start before end" }),
    days: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    active: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("supplement"),
    title: z.string().trim().min(1).max(80),
    dose: z.string().trim().max(80).optional(),
    times: z.array(hm).min(1).max(8),
    days: z.array(z.number().int().min(0).max(6)).max(7).default([]),
    active: z.boolean().optional(),
  }),
]);

const BAD = "بيانات التذكير غير صحيحة";
const COACH_OWNED = "التذكير ده حطه الكابتن — تقدر تقفله بس";

function revalidate(clientId: string) {
  revalidatePath("/client/reminders");
  revalidatePath("/client");
  revalidatePath(`/coach/clients/${clientId}`);
}

async function coachOwnsClient(coachId: string, clientId: string) {
  if (!Types.ObjectId.isValid(clientId)) return false;
  await connectToDatabase();
  return !!(await User.exists({ _id: clientId, role: "client", "clientProfile.coach": coachId }));
}

// ─── client ────────────────────────────────────────────────────────────────

export async function saveMyReminderAction(id: string | null, input: ReminderInput): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = reminderSchema.safeParse(input);
    if (!parsed.success) return fail(BAD, "VALIDATION");
    const { clientId } = await getClientWriteCtx();
    if (id) {
      const res = await updateReminder(id, { role: "client", clientId }, parsed.data);
      if (!res.ok) return fail(res.error === "COACH_OWNED" ? COACH_OWNED : "غير موجود", res.error);
    } else {
      const coachId = await getOwnCoachId(clientId);
      if (!coachId) return fail("لا يوجد مدرب", "NO_COACH");
      await createReminder({ clientId, coachId, createdBy: "client" }, parsed.data);
    }
    revalidate(clientId);
    return ok();
  });
}

export async function toggleMyReminderAction(id: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    const res = await setReminderActive(id, { role: "client", clientId }, active);
    if (!res.ok) return fail("غير موجود", res.error);
    revalidate(clientId);
    return ok();
  });
}

export async function deleteMyReminderAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    const res = await deleteReminder(id, { role: "client", clientId });
    if (!res.ok) return fail(res.error === "COACH_OWNED" ? COACH_OWNED : "غير موجود", res.error);
    revalidate(clientId);
    return ok();
  });
}

export async function addWaterAction(deltaMl: number): Promise<ActionResult<{ ml: number }>> {
  return runAction(async () => {
    if (!Number.isInteger(deltaMl) || deltaMl === 0 || Math.abs(deltaMl) > 2000) return fail(BAD, "VALIDATION");
    const { clientId } = await getClientWriteCtx();
    const ml = await addWater(clientId, deltaMl);
    revalidatePath("/client/reminders");
    revalidatePath("/client");
    return ok({ ml });
  });
}

export async function setDoseTakenAction(key: string, taken: boolean): Promise<ActionResult> {
  return runAction(async () => {
    if (!/^[a-f0-9]{24}@([01]\d|2[0-3]):[0-5]\d$/.test(key)) return fail(BAD, "VALIDATION");
    const { clientId } = await getClientWriteCtx();
    if (!(await setDoseTaken(clientId, key, taken))) return fail("غير موجود", "NOT_FOUND");
    revalidatePath("/client/reminders");
    revalidatePath("/client");
    return ok();
  });
}

// ─── coach ─────────────────────────────────────────────────────────────────

export async function saveClientReminderAction(
  clientId: string,
  id: string | null,
  input: ReminderInput,
): Promise<ActionResult> {
  return runAction(async () => {
    const parsed = reminderSchema.safeParse(input);
    if (!parsed.success) return fail(BAD, "VALIDATION");
    const { coachId } = await getCoachAreaWriteCtxFor(canManageClients);
    if (!(await coachOwnsClient(coachId, clientId))) return fail("غير موجود", "NOT_FOUND");
    if (id) {
      const res = await updateReminder(id, { role: "coach", coachId }, parsed.data);
      if (!res.ok || res.clientId !== clientId) return fail("غير موجود", "NOT_FOUND");
    } else {
      await createReminder({ clientId, coachId, createdBy: "coach" }, parsed.data);
    }
    revalidate(clientId);
    return ok();
  });
}

export async function toggleClientReminderAction(id: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { coachId } = await getCoachAreaWriteCtxFor(canManageClients);
    const res = await setReminderActive(id, { role: "coach", coachId }, active);
    if (!res.ok) return fail("غير موجود", res.error);
    revalidate(res.clientId);
    return ok();
  });
}

export async function deleteClientReminderAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { coachId } = await getCoachAreaWriteCtxFor(canManageClients);
    const res = await deleteReminder(id, { role: "coach", coachId });
    if (!res.ok) return fail("غير موجود", res.error);
    revalidate(res.clientId);
    return ok();
  });
}
