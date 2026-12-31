import type { ClientGoal } from "@/lib/constants";
import type { MacroRatio } from "./types";

/**
 * Daily calories and macros for a client, worked out from fixed formulas.
 * Never asked of the AI, so the same answers always give the same numbers.
 */
export interface TargetInput {
  gender: "male" | "female";
  age: number;
  weight: number;
  height: number;
  goal: ClientGoal;
  workActivity?: string;
  steps?: string;
  trainingDays?: string;
}

export interface Targets {
  bmr: number;
  activity: number;
  /** Calories that keep the current weight. */
  maintenance: number;
  calories: number;
  ratio: MacroRatio;
  /** Things the coach should know about how the numbers were reached. */
  warnings: ("underweight" | "raised_to_minimum")[];
}

const WORK: Record<string, number> = { sitting: 1.3, standing: 1.4, moving: 1.5, hard: 1.6 };
const STEPS: Record<string, number> = { lt3: -0.05, "6to10": 0.05, gt10: 0.1 };
const TRAINING: Record<string, number> = { "1to2": 0.05, "3to4": 0.1, "5plus": 0.17 };

/** Share of maintenance calories, and protein per kg, for each goal. */
const GOALS: Record<ClientGoal, { factor: number; protein: number }> = {
  fat_loss: { factor: 0.8, protein: 2 },
  muscle_building: { factor: 1.1, protein: 1.8 },
  athletic_conditioning: { factor: 1, protein: 1.6 },
};
const FAT_SHARE = 28;
const MIN_CALORIES = { male: 1500, female: 1200 };

export function dailyTargets(c: TargetInput): Targets {
  // Mifflin–St Jeor.
  const bmr = 10 * c.weight + 6.25 * c.height - 5 * c.age + (c.gender === "male" ? 5 : -161);
  const activity = Math.min(
    1.9,
    Math.max(1.2, (WORK[c.workActivity ?? ""] ?? 1.35) + (STEPS[c.steps ?? ""] ?? 0) + (TRAINING[c.trainingDays ?? ""] ?? 0)),
  );
  const maintenance = bmr * activity;
  const m2 = (c.height / 100) ** 2;
  const warnings: Targets["warnings"] = [];

  let factor = GOALS[c.goal].factor;
  if (factor < 1 && c.weight / m2 < 18.5) {
    factor = 1; // never cut an underweight client
    warnings.push("underweight");
  }
  let calories = maintenance * factor;
  const floor = Math.max(MIN_CALORIES[c.gender], factor < 1 ? Math.min(bmr, maintenance) : 0);
  if (calories < floor) {
    calories = floor;
    warnings.push("raised_to_minimum");
  }
  calories = Math.ceil(calories / 50) * 50;

  // Protein follows a healthy-range weight, or very heavy clients get absurd amounts.
  const protein = Math.min(38, Math.max(18, (Math.min(c.weight, 27 * m2) * GOALS[c.goal].protein * 4 * 100) / calories));
  return {
    bmr: Math.round(bmr),
    activity: Math.round(activity * 100) / 100,
    maintenance: Math.round(maintenance),
    calories,
    ratio: { protein: Math.round(protein), fat: FAT_SHARE, carbs: 100 - FAT_SHARE - Math.round(protein) },
    warnings,
  };
}
