"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getClientCtx } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";
import { IntakeClosedError, saveIntakeDraft, submitIntake } from "@/lib/services/intake";

// Generous transport limits; the real per-question checks live in cleanIntake.
const answersSchema = z
  .record(z.string().max(60), z.string().max(2000))
  .refine((r) => Object.keys(r).length <= 200);

/** Autosave between chapters, so the client can leave and come back. */
export async function saveIntakeDraftAction(answers: Record<string, string>, step: number): Promise<ActionResult> {
  return runAction(async () => {
    // Not getClientWriteCtx: a client waiting for activation has no subscription yet.
    const { clientId } = await getClientCtx();
    const parsed = answersSchema.safeParse(answers);
    if (!parsed.success) return fail("بيانات غير صالحة", "VALIDATION");
    try {
      await saveIntakeDraft(clientId, parsed.data, Number(step));
      return ok();
    } catch (e) {
      if (e instanceof IntakeClosedError) return fail("الاستمارة اتبعتت قبل كده", e.code);
      throw e;
    }
  });
}

export async function submitIntakeAction(answers: Record<string, string>): Promise<ActionResult<{ missing: string[] }>> {
  return runAction(async () => {
    const { clientId } = await getClientCtx();
    const parsed = answersSchema.safeParse(answers);
    if (!parsed.success) return fail("بيانات غير صالحة", "VALIDATION");
    try {
      const missing = await submitIntake(clientId, parsed.data);
      if (missing.length === 0) {
        revalidatePath("/client", "layout");
        revalidatePath("/coach/requests");
        revalidatePath(`/coach/clients/${clientId}`);
      }
      return ok({ missing });
    } catch (e) {
      // Already sent from another tab: that is a success for the client.
      if (e instanceof IntakeClosedError) return ok({ missing: [] });
      throw e;
    }
  });
}
