/**
 * Builds one English text-to-video prompt per WorkoutX exercise for Higgsfield.
 *
 *   npx tsx scripts/higgsfield-prompts.mts
 *
 * Reads  data/workoutx/exercises.json (falls back to exercises.partial.json)
 * Writes data/higgsfield/prompts.json, ordered by popularityRank.
 *
 * Only the exercise NAME and text instructions are used. The WorkoutX GIFs are
 * third-party copyrighted and must never be sent to Higgsfield as references.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type WorkoutxExercise = {
  id: string;
  name: string;
  bodyPart?: string;
  target?: string;
  equipment?: string;
  instructions?: string[];
  popularityRank?: number | null;
};

export type HiggsfieldPrompt = {
  id: string;
  name: string;
  popularityRank: number | null;
  equipment: string | null;
  prompt: string;
};

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "data", "workoutx");
const OUT_DIR = path.join(ROOT, "data", "higgsfield");

// One consistent athlete + studio for every video.
const CHARACTER =
  "One athletic adult man with short dark hair, in a plain black t-shirt, black shorts and white sneakers";
const STUDIO =
  "full body visible head to feet, static locked-off camera, " +
  "seamless pure white studio background and white floor, soft even lighting, " +
  "no text, no logos, no watermark, no other people";

// Movements in the frontal plane (arms/legs out to the sides) read wrong from
// the side — a lateral raise turns into a front raise. Film those from the front.
const FRONT_VIEW =
  /lateral raise|side raise|\bfly\b|\bflye?s?\b|abduct|adduct|jumping jack|side bend|lateral lunge|side lunge|cossack|upright row|shoulder press|overhead press|military press|y raise|crossover|reverse fly/i;

function cameraPhrase(name: string): string {
  return FRONT_VIEW.test(name)
    ? "Front view, facing the camera directly so the arms move out to the sides, not forward"
    : "Strict side view (profile)";
}

function equipmentSetup(name: string, equipment?: string): string {
  const e = `${name} ${equipment ?? ""}`.toLowerCase();
  if (/lateral raise/.test(e) && /cable/.test(e))
    return "He stands centered between two low cable pulleys, cables crossed in front of his hips (left hand holds the right cable, right hand holds the left cable); both arms lift out to the sides, not forward.";
  if (/lateral raise/.test(e)) return "The arms lift out to the sides, not forward, elbows slightly bent, up to shoulder height only.";
  return "";
}
const MOTION =
  "Smooth, controlled tempo with correct, safe form. One full repetition that ends in exactly " +
  "the same pose it started in, so the clip loops seamlessly.";

function equipmentPhrase(equipment?: string): string {
  const e = (equipment ?? "").trim().toLowerCase();
  if (!e || e === "body weight" || e === "bodyweight" || e === "none") return "using only body weight";
  return `using a ${e}`;
}

function cleanInstructions(steps: string[] = []): string {
  return steps
    .map((s) => s.trim())
    .filter((s) => s && !/^repeat\b/i.test(s)) // "Repeat for reps" breaks the single-rep loop
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`))
    .join(" ");
}

export function buildPrompt(ex: WorkoutxExercise): string {
  const target = ex.target ? `, targeting the ${ex.target.toLowerCase()}` : "";
  return [
    `Fitness exercise demonstration video: ${ex.name}.`,
    `${CHARACTER}, ${equipmentPhrase(ex.equipment)}${target}.`,
    `${cameraPhrase(ex.name)}, ${STUDIO}.`,
    equipmentSetup(ex.name, ex.equipment),
    cleanInstructions(ex.instructions),
    MOTION,
  ]
    .filter(Boolean)
    .join(" ");
}

function loadExercises(): WorkoutxExercise[] {
  const file = ["exercises.json", "exercises.partial.json"]
    .map((f) => path.join(SRC_DIR, f))
    .find(existsSync);
  if (!file) throw new Error(`No exercises file in ${SRC_DIR}`);
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const list: WorkoutxExercise[] = Array.isArray(raw) ? raw : raw.exercises ?? Object.values(raw);
  console.log(`Loaded ${list.length} exercises from ${path.basename(file)}`);
  return list;
}

function main() {
  const prompts: HiggsfieldPrompt[] = loadExercises()
    .filter((ex) => ex.id && ex.name)
    .sort((a, b) => (a.popularityRank ?? Infinity) - (b.popularityRank ?? Infinity))
    .map((ex) => ({
      id: String(ex.id),
      name: ex.name,
      popularityRank: ex.popularityRank ?? null,
      equipment: ex.equipment ?? null,
      prompt: buildPrompt(ex),
    }));

  mkdirSync(OUT_DIR, { recursive: true });
  const out = path.join(OUT_DIR, "prompts.json");
  writeFileSync(out, JSON.stringify(prompts, null, 2));
  console.log(`Wrote ${prompts.length} prompts → ${path.relative(ROOT, out)}`);
}

// Only run when executed directly (generate-higgsfield.mts imports the type).
if (process.argv[1] && path.resolve(process.argv[1]).endsWith("higgsfield-prompts.mts")) main();
