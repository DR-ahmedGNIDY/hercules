"use server";

import { revalidatePath } from "next/cache";
import { getCoachAreaWriteCtxFor } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";
import { canAccessNutrition } from "@/lib/permissions/team";
import { approveDraft, generateDraftFromIntake } from "@/lib/services/nutrition-draft";
import { deleteNutritionPlan } from "@/lib/services/nutrition-plans";
import { rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import type { IMeal } from "@/models/NutritionTemplate";

export async function generateNutritionDraftAction(clientId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { coachId } = await getCoachAreaWriteCtxFor(canAccessNutrition);
    if (!rateLimit(RATE_LIMITS.nutritionDraft, coachId).ok) return fail("Too many runs", "AI_RATE_LIMITED");
    const res = await generateDraftFromIntake(coachId, clientId);
    revalidatePath(`/coach/clients/${clientId}`);
    return res.ok ? ok() : fail(res.code, res.code);
  });
}

export async function approveNutritionDraftAction(planId: string, meals: IMeal[]): Promise<ActionResult> {
  return runAction(async () => {
    const { coachId } = await getCoachAreaWriteCtxFor(canAccessNutrition);
    if (!meals.some((m) => m.items.length > 0)) return fail("Empty plan", "EMPTY");
    const { clientId } = await approveDraft(coachId, planId, meals);
    revalidatePath(`/coach/clients/${clientId}`);
    revalidatePath("/coach/nutrition/plans");
    revalidatePath("/client/nutrition");
    return ok();
  });
}

export async function discardNutritionDraftAction(clientId: string, planId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { coachId } = await getCoachAreaWriteCtxFor(canAccessNutrition);
    await deleteNutritionPlan(coachId, planId);
    revalidatePath(`/coach/clients/${clientId}`);
    return ok();
  });
}
