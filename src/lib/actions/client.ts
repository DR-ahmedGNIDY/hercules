"use server";

import { revalidatePath } from "next/cache";
import { getClientCtx, getClientWriteCtx } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";
import { getOwnCoachId, updateOwnProfile, changeOwnPassword } from "@/lib/services/client-self";
import { submitCheckin } from "@/lib/services/checkins";
import { addMeasurement, type MeasurementInput } from "@/lib/services/progress";
import { createNotification } from "@/lib/services/notifications";
import { logExercise, getExerciseHistoryByName, type LogExerciseInput } from "@/lib/services/workout-logs";
import { createWorkoutReport } from "@/lib/services/workout-reports";
import { workoutReportSchema, type WorkoutReportInput } from "@/lib/validations/workout-report";
import { setMealDone } from "@/lib/services/meal-logs";

export async function submitCheckinAction(
  answers: { key: string; value: string }[],
): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    await submitCheckin(clientId, answers);
    revalidatePath("/client/checkin");
    return ok();
  });
}

export async function addMeasurementAction(
  input: MeasurementInput,
): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    const coachId = await getOwnCoachId(clientId);
    if (!coachId) return fail("لا يوجد مدرب", "NO_COACH");
    const hasPhoto = !!(input.photos?.front?.url || input.photos?.side?.url || input.photos?.back?.url);
    const w = input.weight;
    if (w != null && (!Number.isFinite(w) || w < 20 || w > 400)) return fail("الوزن غير صحيح", "BAD_WEIGHT");
    if (w == null && !hasPhoto && input.chest == null && input.waist == null && input.arms == null && input.thighs == null && input.bodyFat == null)
      return fail("سجّل صورة أو وزن على الأقل", "EMPTY");
    await addMeasurement(clientId, coachId, input);
    revalidatePath("/client/progress");
    revalidatePath("/coach/progress/photos");
    revalidatePath(`/coach/clients/${clientId}`);
    // Let the coach know — never block the check-in on a notification failure.
    try {
      const { User } = await import("@/models/User");
      const me = await User.findById(clientId).select("name").lean();
      const name = me?.name ?? "";
      const what = hasPhoto ? (w != null ? `صورة + وزن ${w} كجم` : "صورة جديدة") : w != null ? `وزن ${w} كجم` : "قياسات جديدة";
      const whatEn = hasPhoto ? (w != null ? `photo + ${w} kg` : "new photo") : w != null ? `${w} kg` : "new measurements";
      await createNotification({
        recipient: coachId,
        type: "new_checkin",
        titleAr: `متابعة جديدة من ${name}`,
        titleEn: `New check-in from ${name}`,
        bodyAr: what,
        bodyEn: whatEn,
        link: `/coach/progress/photos?client=${clientId}`,
        target: { route: "coach_progress", entityId: clientId },
      });
    } catch (err) {
      console.error("[progress] coach notification failed", err);
    }
    return ok();
  });
}

export async function updateOwnProfileAction(input: {
  name?: string;
  phone?: string;
  height?: number;
  weight?: number;
}): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientCtx();
    await updateOwnProfile(clientId, input);
    revalidatePath("/client/profile");
    revalidatePath("/client");
    return ok();
  });
}

export async function changeOwnPasswordAction(
  current: string,
  next: string,
): Promise<ActionResult> {
  return runAction(async () => {
    if (!next || next.length < 8) return fail("كلمة المرور 8 أحرف على الأقل", "WEAK");
    const { clientId } = await getClientCtx();
    const res = await changeOwnPassword(clientId, current, next);
    if (!res.ok) return fail("كلمة المرور الحالية غير صحيحة", res.error);
    return ok();
  });
}

export async function logExerciseAction(
  input: LogExerciseInput,
): Promise<ActionResult<{ oneRm: number }>> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    const coachId = await getOwnCoachId(clientId);
    if (!coachId) return fail("لا يوجد مدرب", "NO_COACH");
    await logExercise(clientId, coachId, input);
    revalidatePath("/client/workout");
    const { bestOneRm } = await import("@/lib/services/workout-logs");
    return ok({ oneRm: bestOneRm(input.sets) });
  });
}

export async function setMealDoneAction(
  planId: string,
  mealIndex: number,
  done: boolean,
): Promise<ActionResult> {
  return runAction(async () => {
    const { clientId } = await getClientWriteCtx();
    await setMealDone(clientId, planId, mealIndex, done);
    revalidatePath("/client/nutrition");
    revalidatePath("/coach/nutrition/progress");
    return ok();
  });
}

export async function searchExerciseHistoryAction(
  query: string,
): Promise<ActionResult<unknown[]>> {
  return runAction(async () => {
    const { clientId } = await getClientCtx();
    if (!query.trim()) return ok([]);
    const docs = await getExerciseHistoryByName(clientId, query);
    return ok(docs);
  });
}

export async function submitWorkoutReportAction(
  input: WorkoutReportInput,
): Promise<ActionResult<{ id: string; whatsappLink: string | null }>> {
  return runAction(async () => {
    const parsed = workoutReportSchema.safeParse(input);
    if (!parsed.success) return fail("بيانات غير صالحة", "VALIDATION");
    const { clientId } = await getClientWriteCtx();
    const coachId = await getOwnCoachId(clientId);
    if (!coachId) return fail("لا يوجد مدرب", "NO_COACH");
    const res = await createWorkoutReport(clientId, coachId, parsed.data);
    revalidatePath("/client/workout");
    revalidatePath("/coach/workout-reports");
    return ok(res);
  });
}
