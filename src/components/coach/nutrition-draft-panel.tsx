"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { NutritionBuilder } from "@/components/builders/nutrition-builder";
import { IntakeAnswers } from "@/components/intake/intake-answers";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { IntakeAnswers as Answers } from "@/config/intake-form";
import { approveNutritionDraftAction, discardNutritionDraftAction, generateNutritionDraftAction } from "@/lib/actions/nutrition-draft";
import { savePlanBuilderAction } from "@/lib/actions/programs";
import type { mealsToBuilder } from "@/lib/builder-mappers";
import type { IMeal } from "@/models/NutritionTemplate";

export interface NutritionDraft {
  running: boolean;
  error: string | null;
  plan: {
    id: string;
    nameAr: string;
    nameEn: string;
    meals: ReturnType<typeof mealsToBuilder>;
    ai: { bmr: number; maintenance: number; calories: number; protein: number; carbs: number; fat: number; warnings: string[] } | null;
  } | null;
}

type T = { ar: string; en: string };
const ERRORS: Record<string, T> = {
  UNDER_18: { ar: "العميل أقل من 18 سنة، فلازم تعمل نظامه بنفسك.", en: "This client is under 18, so their plan must be made by you." },
  PREGNANCY: { ar: "العميلة حامل أو بترضّع، فلازم تعمل نظامها بنفسك مع دكتورها.", en: "This client is pregnant or breastfeeding. Make the plan yourself, with her doctor." },
  NOT_ENOUGH_FOODS: { ar: "بعد استبعاد الحساسية مفيش أكل كفاية في المكتبة. ضيف أصناف أو اعمل النظام بنفسك.", en: "After removing allergens there are not enough foods in the library. Add foods or make the plan yourself." },
  AI_NOT_CONFIGURED: { ar: "مفتاح Gemini مش موجود على السيرفر.", en: "The Gemini key is not set on the server." },
  AI_RATE_LIMITED: { ar: "وصلنا للحد المسموح من الطلبات. جرّب بعد شوية.", en: "The request limit was reached. Try again in a while." },
  RUNNING: { ar: "النظام بيتجهّز دلوقتي.", en: "The plan is already being prepared." },
  NO_INTAKE: { ar: "استمارة العميل مش كاملة.", en: "The client's questionnaire is not complete." },
};
const FAILED: T = { ar: "معرفناش نجهّز النظام. جرّب تاني.", en: "The plan could not be prepared. Try again." };
const WARNINGS: Record<string, T> = {
  underweight: { ar: "وزن العميل أقل من الطبيعي، فماقللناش السعرات رغم إن هدفه نزول الوزن.", en: "The client is underweight, so calories were not cut even though the goal is fat loss." },
  raised_to_minimum: { ar: "السعرات اترفعت للحد الأدنى الآمن.", en: "Calories were raised to the safe minimum." },
  off_target: { ar: "مجموع الوجبات بعيد شوية عن الهدف. راجع الكميات.", en: "The meals are slightly off the target. Check the portions." },
  allergy_unknown: { ar: "العميل كتب حساسية من حاجة ماعرفناش نستبعدها لوحدنا. راجع الوجبات عليها.", en: "The client typed an allergy we could not exclude automatically. Check the meals against it." },
  allergies_not_asked: { ar: "الاستمارة دي قديمة ومفيهاش سؤال الحساسية. اسأل العميل قبل الاعتماد.", en: "This older questionnaire did not ask about allergies. Ask the client before approving." },
};
/** Retrying can't change these: the coach has to make the plan. */
const FINAL = ["UNDER_18", "PREGNANCY", "NO_INTAKE"];

/** The plan prepared from the questionnaire: prepare, review, edit, approve. */
export function NutritionDraftPanel({
  clientId,
  draft,
  intake,
  canWrite,
  onApproved,
}: {
  clientId: string;
  draft: NutritionDraft;
  intake: Answers;
  canWrite: boolean;
  onApproved: (plan: { id: string; nameAr: string; nameEn: string; meals: IMeal[] }) => void;
}) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [failed, setFailed] = useState<string | null>(null);
  const [generating, startGenerating] = useTransition();
  const [discarding, startDiscarding] = useTransition();
  const busy = generating || draft.running;
  const plan = draft.plan;
  const error = failed ?? draft.error;

  // An automatic run has no action to wait for, so look for its result.
  useEffect(() => {
    if (!draft.running || generating) return;
    const id = setInterval(() => router.refresh(), 5_000);
    return () => clearInterval(id);
  }, [draft.running, generating, router]);

  function generate() {
    if (plan && !window.confirm(L("المسودة الحالية وتعديلاتك عليها هتتبدّل بواحدة جديدة. تكمّل؟", "The current draft and your edits will be replaced. Continue?"))) return;
    setFailed(null);
    startGenerating(async () => {
      const res = await generateNutritionDraftAction(clientId).catch(() => null);
      if (!res?.ok) setFailed(res?.code ?? "FAILED");
      router.refresh();
    });
  }

  function discard() {
    if (!plan || !window.confirm(L("تمسح المسودة؟", "Delete the draft?"))) return;
    startDiscarding(async () => {
      await discardNutritionDraftAction(clientId, plan.id);
      router.refresh();
    });
  }

  async function approve(meals: unknown[]) {
    const res = await approveNutritionDraftAction(plan!.id, meals as IMeal[]);
    if (res.ok) onApproved({ id: plan!.id, nameAr: plan!.nameAr, nameEn: plan!.nameEn, meals: meals as IMeal[] });
    return res;
  }

  const button = canWrite && !FINAL.includes(error ?? "") && (
    <Button variant={plan ? "outline" : "default"} onClick={generate} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : plan ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
      {busy
        ? L("بيتجهّز… ممكن ياخد دقيقة", "Preparing… up to a minute")
        : plan
          ? L("ولّد من جديد", "Generate again")
          : error
            ? L("جرّب تاني", "Try again")
            : L("جهّز نظام من الاستمارة", "Prepare a plan from the questionnaire")}
    </Button>
  );
  const problem = error && !busy && (
    <p role="alert" className="text-sm text-destructive">{(ERRORS[error] ?? FAILED)[locale]}</p>
  );

  if (!plan) {
    return (
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="font-semibold">{L("نظام غذائي بالذكاء الاصطناعي", "AI nutrition plan")}</p>
            {problem || (
              <p className="text-sm text-muted-foreground">
                {L("بيتعمل من إجابات الاستمارة ويتحفظ مسودة ليك. العميل مش هيشوفه غير لما تعتمده.", "Made from the questionnaire and saved as your draft. The client sees it only after you approve.")}
              </p>
            )}
          </div>
          {button}
        </CardContent>
      </Card>
    );
  }

  const ai = plan.ai;
  return (
    <section className="mb-8 rounded-3xl border border-primary/30 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">{L("مسودة مستنية مراجعتك", "Draft waiting for your review")}</h2>
          <p className="text-sm text-muted-foreground">
            {L("اتعملت بالذكاء الاصطناعي من الاستمارة. عدّل اللي تحبه، والعميل مش هيشوفها غير لما تعتمدها.", "Made by AI from the questionnaire. Edit anything; the client sees it only after you approve.")}
          </p>
          {problem}
        </div>
        <div className="flex shrink-0 gap-2">
          {button}
          {canWrite && (
            <Button variant="ghost" size="icon" onClick={discard} disabled={discarding || busy} aria-label={L("امسح المسودة", "Delete draft")}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      </div>

      {ai && (
        <p className="mb-3 rounded-2xl bg-muted/50 p-4 text-sm leading-relaxed">
          {L(
            `جسمه بيحرق حوالي ${ai.maintenance} سعرة في اليوم، والهدف المحسوب ${ai.calories} سعرة: بروتين ${Math.round(ai.protein)} جم، كارب ${Math.round(ai.carbs)} جم، دهون ${Math.round(ai.fat)} جم.`,
            `Burns about ${ai.maintenance} kcal a day. Calculated target: ${ai.calories} kcal, with ${Math.round(ai.protein)} g protein, ${Math.round(ai.carbs)} g carbs and ${Math.round(ai.fat)} g fat.`,
          )}
        </p>
      )}
      {ai && ai.warnings.length > 0 && (
        <ul className="mb-3 space-y-1.5 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm">
          {ai.warnings.map((w) => (
            <li key={w} className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              {WARNINGS[w]?.[locale] ?? w}
            </li>
          ))}
        </ul>
      )}
      <IntakeAnswers answers={intake} alertsOnly className="mb-5" />

      <NutritionBuilder
        key={plan.id}
        initialNameAr={plan.nameAr}
        initialNameEn={plan.nameEn}
        initialMeals={plan.meals}
        onSave={(d) => savePlanBuilderAction(plan.id, d.meals as IMeal[])}
        onApprove={canWrite ? (d) => approve(d.meals) : undefined}
      />
    </section>
  );
}
