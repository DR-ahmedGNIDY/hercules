import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { logError } from "@/lib/logging/error-log";
import { PermissionError } from "@/lib/permissions";
import { serialize } from "@/lib/serialize";
import { AiError, isAiConfigured } from "@/lib/ai/gemini";
import { clientLinesForAi, foodsForClient, generatorGoal, hasUnknownAllergy } from "@/lib/ai/intake-foods";
import { pickFoodsWithAi } from "@/lib/ai/nutrition-picker";
import { ageFrom } from "@/config/intake-form";
import { fitPlan } from "@/lib/generator/fit";
import { dailyTargets } from "@/lib/generator/targets";
import { GeneratorError } from "@/lib/generator/types";
import { ClientIntake, type DraftErrorCode } from "@/models/ClientIntake";
import { NutritionPlan } from "@/models/NutritionPlan";
import type { IMeal } from "@/models/NutritionTemplate";
import { User } from "@/models/User";
import type { ClientGoal } from "@/lib/constants";
import { computePlanTotals } from "./nutrition-calc";
import { loadFoodPool } from "./nutrition-generator";
import { createNotification } from "./notifications";

/** A run older than this died with its server and may be started again. */
const STALE_MS = 2 * 60_000;

export class DraftError extends Error {
  constructor(public code: DraftErrorCode) {
    super(code);
    this.name = "DraftError";
  }
}

function codeOf(e: unknown): DraftErrorCode {
  if (e instanceof DraftError) return e.code;
  if (e instanceof GeneratorError) return "NOT_ENOUGH_FOODS";
  if (e instanceof AiError) return e.code === "NOT_CONFIGURED" ? "AI_NOT_CONFIGURED" : e.code === "RATE_LIMITED" ? "AI_RATE_LIMITED" : "AI_FAILED";
  return "FAILED";
}

/**
 * Builds a nutrition plan from the client's questionnaire and stores it as a
 * draft that only the coach sees. Calories and grams come from formulas; the
 * AI only chooses which foods go together. An earlier draft is replaced once
 * the new one is ready.
 */
export async function generateDraftFromIntake(coachId: string, clientId: string): Promise<{ ok: true } | { ok: false; code: DraftErrorCode }> {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(clientId)) throw new PermissionError("Client not found", "NOT_FOUND");
  const coach = new Types.ObjectId(coachId);
  const client = await User.findOne({ _id: clientId, role: "client", "clientProfile.coach": coach }).select("name").lean();
  if (!client) throw new PermissionError("Client not found", "NOT_FOUND");

  // Taking the lock and reading the answers is one step, so two clicks run once.
  const intake = await ClientIntake.findOneAndUpdate(
    {
      client: clientId,
      coach,
      submittedAt: { $ne: null },
      $or: [{ "nutritionDraft.status": { $ne: "running" } }, { "nutritionDraft.at": { $lt: new Date(Date.now() - STALE_MS) } }],
    },
    { $set: { "nutritionDraft.status": "running", "nutritionDraft.at": new Date(), "nutritionDraft.error": null }, $inc: { "nutritionDraft.runs": 1 } },
    { new: true },
  ).lean();
  if (!intake) {
    return { ok: false, code: (await ClientIntake.exists({ client: clientId, coach, submittedAt: { $ne: null } })) ? "RUNNING" : "NO_INTAKE" };
  }

  const finish = (status: "done" | "failed", error: DraftErrorCode | null) =>
    ClientIntake.updateOne({ _id: intake._id }, { $set: { "nutritionDraft.status": status, "nutritionDraft.error": error } });

  try {
    const a = intake.answers;
    const age = ageFrom(a.birthDate);
    if (age === null || !a.weight || !a.height || !a.mainGoal || !a.gender) throw new DraftError("NO_INTAKE");
    if (age < 18) throw new DraftError("UNDER_18");
    if (a.pregnancy === "pregnant" || a.pregnancy === "breastfeeding") throw new DraftError("PREGNANCY");
    if (!isAiConfigured()) throw new DraftError("AI_NOT_CONFIGURED");

    const goal = a.mainGoal as ClientGoal;
    const targets = dailyTargets({
      gender: a.gender as "male" | "female",
      age,
      weight: Number(a.weight),
      height: Number(a.height),
      goal,
      workActivity: a.workActivity,
      steps: a.steps,
      trainingDays: a.trainingDays,
    });
    const library = await loadFoodPool({ role: "coach", coachId });
    const pool = foodsForClient(library, a);
    const input = {
      calories: targets.calories,
      ratio: targets.ratio,
      goal: generatorGoal(goal, a.diet),
      mealsPerDay: Number(a.mealsPerDay) || 4,
      // A repeat run should give the coach something different.
      seed: (intake.nutritionDraft?.runs ?? 1) - 1,
    };
    const selection = await pickFoodsWithAi(pool, input, "", clientLinesForAi(a));
    const plan = fitPlan(pool, input, selection);

    const meals = plan.meals.map((m) => ({ ...m, items: m.items.map((it) => ({ ...it, substitutes: [] })) })) as unknown as IMeal[];
    const created = await NutritionPlan.create({
      client: new Types.ObjectId(clientId),
      coach,
      nameAr: `نظام غذائي ${client.name}`,
      nameEn: `${client.name}'s nutrition plan`,
      meals,
      totals: computePlanTotals(meals),
      status: "draft",
      ai: {
        bmr: targets.bmr,
        maintenance: targets.maintenance,
        calories: plan.target.calories,
        protein: plan.target.protein,
        carbs: plan.target.carbs,
        fat: plan.target.fat,
        warnings: [
          ...targets.warnings,
          ...(plan.withinTolerance ? [] : ["off_target"]),
          ...(a.allergies ? [] : ["allergies_not_asked"]),
          ...(hasUnknownAllergy(library, a) ? ["allergy_unknown"] : []),
        ],
      },
    });
    await NutritionPlan.deleteMany({ client: clientId, coach, status: "draft", _id: { $ne: created._id } });
    await finish("done", null);
  } catch (e) {
    const code = codeOf(e);
    await finish("failed", code);
    if (code === "FAILED" || code === "AI_FAILED") {
      const error = e instanceof Error ? e : new Error(String(e));
      // The message never holds answers: AiError carries only model and status.
      await logError({ type: "SERVER_ERROR", message: `Nutrition draft failed: ${error.message}`, stack: error.stack, coachId, action: "generateDraftFromIntake" }, e).catch(() => {});
    }
    return { ok: false, code };
  }

  await createNotification({
    recipient: coachId,
    type: "new_nutrition_plan",
    titleAr: `نظام ${client.name} الغذائي جاهز لمراجعتك`,
    titleEn: `${client.name}'s nutrition plan is ready for your review`,
    link: `/coach/clients/${clientId}?tab=nutrition`,
  }).catch((e) => console.error("[nutrition-draft] notification failed", e));
  return { ok: true };
}

/**
 * The automatic run, once the client is active AND the questionnaire is in,
 * whichever comes last. Never replaces work the coach already has.
 */
export async function autoGenerateDraft(clientId: string): Promise<void> {
  try {
    if (!isAiConfigured()) return;
    await connectToDatabase();
    const client = await User.findOne({ _id: clientId, role: "client", "clientProfile.signupStatus": "approved" }).select("clientProfile.coach").lean();
    const coach = client?.clientProfile?.coach;
    if (!coach) return;
    if (!(await ClientIntake.exists({ client: clientId, submittedAt: { $ne: null }, "nutritionDraft.runs": { $not: { $gt: 0 } } }))) return;
    if (await NutritionPlan.exists({ client: clientId, status: { $in: ["active", "draft"] } })) return;
    await generateDraftFromIntake(String(coach), clientId);
  } catch (e) {
    // Runs after the response was sent: there is nobody to throw to.
    console.error("[nutrition-draft] automatic run failed", e);
  }
}

export async function getDraftState(coachId: string, clientId: string) {
  await connectToDatabase();
  const scope = { coach: new Types.ObjectId(coachId), client: new Types.ObjectId(clientId) };
  const [plan, intake] = await Promise.all([
    NutritionPlan.findOne({ ...scope, status: "draft" }).sort({ createdAt: -1 }).lean(),
    ClientIntake.findOne({ ...scope, submittedAt: { $ne: null } }).select("nutritionDraft").lean(),
  ]);
  const run = intake?.nutritionDraft;
  const running = run?.status === "running" && !!run.at && Date.now() - new Date(run.at).getTime() < STALE_MS;
  return {
    plan: plan ? serialize(plan) : null,
    running,
    error: running || run?.status === "done" ? null : run?.status === "running" ? ("FAILED" as const) : (run?.error ?? null),
  };
}

/** Saves the coach's final edits and hands the plan to the client. */
export async function approveDraft(coachId: string, planId: string, meals: IMeal[]): Promise<{ clientId: string }> {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(planId)) throw new PermissionError("Plan not found", "NOT_FOUND");
  const coach = new Types.ObjectId(coachId);
  const plan = await NutritionPlan.findOne({ _id: planId, coach, status: "draft" });
  if (!plan) throw new PermissionError("Plan not found", "NOT_FOUND");
  plan.meals = meals;
  plan.totals = computePlanTotals(meals);
  plan.status = "active";
  plan.startDate = new Date();
  await plan.save();
  await NutritionPlan.updateMany({ client: plan.client, coach, status: "active", _id: { $ne: plan._id } }, { $set: { status: "archived" } });
  await createNotification({
    recipient: String(plan.client),
    type: "new_nutrition_plan",
    titleAr: "نظامك الغذائي الجديد جاهز",
    titleEn: "Your new nutrition plan is ready",
    link: "/client/nutrition",
  });
  return { clientId: String(plan.client) };
}
