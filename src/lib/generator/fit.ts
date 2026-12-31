import { foodFitsMeal } from "@/lib/constants";
import { MEALS_PER_DAY_SEQUENCE } from "./config";
import { dietAllows, generatePlan } from "./engine";
import type { EngineFood, GeneratedPlan, GeneratorInput } from "./types";

/** How far a plan is from its targets; calories and protein matter most. */
function distance({ totals, target }: GeneratedPlan): number {
  const off = (k: "calories" | "protein" | "carbs" | "fat") => Math.abs(totals[k] - target[k]) / Math.max(1, target[k]);
  return off("calories") * 3 + off("protein") * 2 + off("carbs") + off("fat");
}

/** Bigger days need another food rather than a bigger plate. */
const MAX_ITEMS = { breakfast: 5, lunch: 5, dinner: 5, snack: 3 };
const SNACK_FOODS = ["fruits", "dairy", "healthy_fats"];
const MAX_CHANGES = 6;
const PER_CATEGORY = 5;

/**
 * Real portions limit how much one food can carry, so the chosen foods don't
 * always reach the targets. Adds or swaps one food at a time, each time the one
 * that helps most, and stops as soon as the day is on target.
 */
export function fitPlan(library: EngineFood[], input: GeneratorInput, selection: string[][]): GeneratedPlan {
  // Someone eating 3500 kcal is served more rice than someone eating 1500.
  const bigger = Math.min(1.5, Math.max(1, input.calories / 2500));
  const pool = library.map((f) =>
    f.category === "carbs" && f.portion ? { ...f, portion: [f.portion[0], Math.round(f.portion[1] * bigger)] as [number, number] } : f,
  );
  const byId = new Map(pool.map((f) => [f.id, f]));
  const sequence = MEALS_PER_DAY_SEQUENCE[input.mealsPerDay] ?? MEALS_PER_DAY_SEQUENCE[3];
  const ranked = pool
    .filter((f) => f.category !== "vegetables" && dietAllows(f, input.goal))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));

  const isMain = (i: number) => sequence[i] !== "snack";
  const isProtein = (id: string) => byId.get(id)?.category === "protein";

  // Every main meal is built around a protein, whatever was picked.
  const start = selection.map((foods) => foods.filter((id) => byId.has(id)));
  start.forEach((foods, i) => {
    if (!isMain(i) || foods.some(isProtein)) return;
    const taken = new Set(start.flat());
    const food = ranked.find((f) => f.category === "protein" && !taken.has(f.id) && foodFitsMeal(f.meals, sequence[i]));
    // An empty meal is left to the engine, which composes it whole.
    if (food && foods.length > 0) foods.push(food.id);
  });
  let best = generatePlan(pool, input, start);

  for (let change = 0; change < MAX_CHANGES && !best.withinTolerance; change++) {
    const day = best.meals.map((m) => m.items.map((i) => i.food));
    const used = new Set(day.flat());
    let improved: GeneratedPlan | null = null;
    best.meals.forEach((meal, mi) => {
      const count = new Map<string, number>();
      const options = ranked.filter((f) => {
        if (used.has(f.id) || !foodFitsMeal(f.meals, meal.type)) return false;
        if (meal.type === "snack" && !SNACK_FOODS.includes(f.category)) return false;
        const n = count.get(f.category) ?? 0;
        count.set(f.category, n + 1);
        return n < PER_CATEGORY;
      });
      const tries: string[][] = [];
      // Dropping a food helps when even the smallest portions are too much.
      if (day[mi].length > 2) for (const id of day[mi]) {
        const rest = day[mi].filter((x) => x !== id);
        if (!isMain(mi) || rest.some(isProtein)) tries.push(rest);
      }
      for (const f of options) {
        const same = day[mi].filter((id) => byId.get(id)?.category === f.category);
        // Two of a kind on one plate is a swap's job, not an addition's.
        if (day[mi].length < MAX_ITEMS[meal.type] && same.length === 0) tries.push([...day[mi], f.id]);
        for (const id of same) tries.push(day[mi].map((x) => (x === id ? f.id : x)));
      }
      for (const foods of tries) {
        const plan = generatePlan(pool, input, day.map((d, i) => (i === mi ? foods : d)));
        if (distance(plan) < distance(improved ?? best) - 0.005) improved = plan;
      }
    });
    if (!improved) break;
    best = improved;
  }
  return best;
}
