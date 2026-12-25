import { requireCoachArea } from "@/lib/auth/session";
import { canAccessExercises } from "@/lib/permissions/team";
import { coachCanWrite } from "@/lib/permissions";
import { listExercises, coachCanEditSystemExercises } from "@/lib/services/exercises";
import { ExerciseLibrary, type ExerciseItem } from "@/components/library/exercise-library";

export const dynamic = "force-dynamic";

export default async function CoachExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const ctx = await requireCoachArea(canAccessExercises);
  const sp = await searchParams;
  const [res, canEditSystem] = await Promise.all([
    listExercises(
      { role: "coach", coachId: ctx.coachId },
      { query: sp.q, category: sp.category, page: Number(sp.page) || 1 },
    ),
    coachCanEditSystemExercises(ctx.coachId),
  ]);
  return (
    <ExerciseLibrary
      role="coach"
      items={res.items as unknown as ExerciseItem[]}
      total={res.total}
      page={res.page}
      pages={res.pages}
      query={sp.q ?? ""}
      category={sp.category ?? "all"}
      canWrite={coachCanWrite(ctx.status)}
      canEditSystem={canEditSystem}
    />
  );
}
