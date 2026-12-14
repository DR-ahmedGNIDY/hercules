import { unstable_cache, revalidateTag } from "next/cache";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Exercise } from "@/models/Exercise";
import { serialize } from "@/lib/serialize";
import { PermissionError } from "@/lib/permissions";
import { getPrimaryCoachId } from "./coach-account";
import type { ExerciseData } from "@/lib/validations/exercise";
import { HOME_FILTER } from "@/lib/constants";

export type ExerciseScope =
  | { role: "super_admin" }
  | { role: "coach"; coachId: string };

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface ListOpts {
  query?: string;
  category?: string;
  /** "system" = only system exercises, "mine" = only this coach's own custom exercises (coach scope only). */
  visibility?: "all" | "system" | "mine";
  page?: number;
  limit?: number;
}

/** Visibility: coach sees system + their own custom; admin sees system only. */
function visibilityFilter(scope: ExerciseScope, visibility?: "all" | "system" | "mine") {
  if (scope.role === "coach") {
    if (visibility === "system") return { isSystemExercise: true };
    if (visibility === "mine") return { createdByCoach: new Types.ObjectId(scope.coachId) };
    return {
      $or: [
        { isSystemExercise: true },
        { createdByCoach: new Types.ObjectId(scope.coachId) },
      ],
    };
  }
  return { isSystemExercise: true };
}

/** Cache tag for every cached exercise-list result. */
export const EXERCISES_CACHE_TAG = "exercises";

/**
 * Drops all cached exercise lists. Call after ANY write to the Exercise
 * collection. Safe outside a Next.js request (seed/import scripts), where
 * there is no cache to clear and revalidateTag would throw.
 */
export function invalidateExerciseCache() {
  try {
    revalidateTag(EXERCISES_CACHE_TAG);
  } catch {
    /* not inside a Next.js request — nothing cached to drop */
  }
}

/**
 * Exercise lists are cached on the server (keyed by scope + filters + page) —
 * the library changes rarely and is shared by the whole academy. Writes clear
 * the cache via invalidateExerciseCache(); the hourly revalidate is only a
 * safety net for edits made directly in the database. Auth is checked by the
 * callers before this, never inside the cache.
 */
export async function listExercises(scope: ExerciseScope, opts: ListOpts = {}) {
  return cachedQueryExercises(scope, opts);
}

const cachedQueryExercises = unstable_cache(
  (scope: ExerciseScope, opts: ListOpts) => queryExercises(scope, opts),
  ["exercises:list"],
  { tags: [EXERCISES_CACHE_TAG], revalidate: 3600 },
);

async function queryExercises(scope: ExerciseScope, opts: ListOpts) {
  await connectToDatabase();
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(60, Math.max(1, opts.limit ?? 24));

  const and: Record<string, unknown>[] = [visibilityFilter(scope, opts.visibility)];
  if (opts.category === HOME_FILTER) and.push({ isHomeFriendly: true });
  else if (opts.category && opts.category !== "all") and.push({ category: opts.category });
  if (opts.query?.trim()) {
    const rx = new RegExp(escapeRegex(opts.query.trim()), "i");
    and.push({ $or: [{ nameAr: rx }, { nameEn: rx }] });
  }
  const filter = { $and: and };

  const [items, total] = await Promise.all([
    Exercise.find(filter)
      .sort({ isSystemExercise: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Exercise.countDocuments(filter),
  ]);

  return {
    items: serialize(items),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    limit,
  };
}

/** Media-only lookup for a batch of exercise ids (program/template entries
 * only store a reference + denormalized name, not media URLs). */
export async function getExerciseMediaByIds(ids: string[]) {
  await connectToDatabase();
  const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
  if (valid.length === 0) return {} as Record<string, {
    videoUrl?: string; youtubeUrl?: string; imageUrlStart?: string; imageUrlEnd?: string; gifUrl?: string;
  }>;
  const docs = await Exercise.find({ _id: { $in: valid } })
    .select("videoUrl youtubeUrl imageUrlStart imageUrlEnd gifUrl")
    .lean();
  const map: Record<string, { videoUrl?: string; youtubeUrl?: string; imageUrlStart?: string; imageUrlEnd?: string; gifUrl?: string }> = {};
  for (const d of docs) {
    map[String(d._id)] = {
      videoUrl: d.videoUrl,
      youtubeUrl: d.youtubeUrl,
      imageUrlStart: d.imageUrlStart,
      imageUrlEnd: d.imageUrlEnd,
      gifUrl: d.gifUrl,
    };
  }
  return map;
}

export async function getExercise(id: string, scope: ExerciseScope) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(id)) return null;
  const doc = await Exercise.findOne({ _id: id, ...visibilityFilter(scope) }).lean();
  return doc ? serialize(doc) : null;
}

export async function createExercise(scope: ExerciseScope, data: ExerciseData) {
  await connectToDatabase();
  const isSystem = scope.role === "super_admin";
  const doc = await Exercise.create({
    nameAr: data.nameAr,
    nameEn: data.nameEn,
    category: data.category,
    targetMuscles: data.targetMuscles,
    description: data.description,
    instructions: data.instructions,
    commonMistakes: data.commonMistakes,
    coachTips: data.coachTips,
    gifUrl: data.gifUrl || undefined,
    gifPublicId: data.gifPublicId || undefined,
    youtubeUrl: data.youtubeUrl || undefined,
    imageUrlStart: data.imageUrlStart || undefined,
    imageUrlEnd: data.imageUrlEnd || undefined,
    videoUrl: data.videoUrl || undefined,
    videoPublicId: data.videoPublicId || undefined,
    isHomeFriendly: !!data.isHomeFriendly,
    isSystemExercise: isSystem,
    createdByCoach: isSystem ? null : new Types.ObjectId((scope as { coachId: string }).coachId),
  });
  invalidateExerciseCache();
  return doc._id.toString();
}

/**
 * Single-trainer mode: the site's primary coach owns the shared library, so
 * they (and their team) may edit or delete system exercises too. Any other
 * coach account is limited to its own custom exercises.
 */
export async function coachCanEditSystemExercises(coachId: string): Promise<boolean> {
  return (await getPrimaryCoachId()) === coachId;
}

async function assertCanMutate(
  ex: { isSystemExercise: boolean; createdByCoach?: Types.ObjectId | null },
  scope: ExerciseScope,
) {
  if (scope.role === "super_admin") {
    if (!ex.isSystemExercise)
      throw new PermissionError("Cannot edit coach exercise", "FORBIDDEN");
    return;
  }
  if (ex.isSystemExercise) {
    if (!(await coachCanEditSystemExercises(scope.coachId)))
      throw new PermissionError("Cannot edit system exercise", "FORBIDDEN");
    return;
  }
  if (String(ex.createdByCoach) !== scope.coachId)
    throw new PermissionError("Cannot edit another coach's exercise", "FORBIDDEN");
}

export async function updateExercise(id: string, scope: ExerciseScope, data: ExerciseData) {
  await connectToDatabase();
  const ex = await Exercise.findById(id);
  if (!ex) return false;
  await assertCanMutate(ex, scope);
  ex.nameAr = data.nameAr;
  ex.nameEn = data.nameEn;
  ex.category = data.category;
  ex.targetMuscles = data.targetMuscles;
  ex.description = data.description;
  ex.instructions = data.instructions;
  ex.commonMistakes = data.commonMistakes;
  ex.coachTips = data.coachTips;
  ex.gifUrl = data.gifUrl || undefined;
  ex.gifPublicId = data.gifPublicId || undefined;
  ex.youtubeUrl = data.youtubeUrl || undefined;
  ex.imageUrlStart = data.imageUrlStart || undefined;
  ex.imageUrlEnd = data.imageUrlEnd || undefined;
  ex.videoUrl = data.videoUrl || undefined;
  ex.videoPublicId = data.videoPublicId || undefined;
  // Older clients may not send the flag — keep the stored value then.
  if (data.isHomeFriendly !== undefined) ex.isHomeFriendly = data.isHomeFriendly;
  await ex.save();
  invalidateExerciseCache();
  return true;
}

export async function deleteExercise(id: string, scope: ExerciseScope) {
  await connectToDatabase();
  const ex = await Exercise.findById(id);
  if (!ex) return false;
  await assertCanMutate(ex, scope);
  await ex.deleteOne();
  invalidateExerciseCache();
  return true;
}
