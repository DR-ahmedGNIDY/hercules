"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, CheckCircle2, ChevronDown, Loader2, Scale, TrendingDown, TrendingUp, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { LineTrend } from "@/components/dashboard/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CloudinaryUpload } from "@/components/media/cloudinary-upload";
import { ProgressCompare } from "@/components/progress/progress-compare";
import { useI18n } from "@/components/providers/i18n-provider";
import { toast } from "@/components/ui/toast";
import { addMeasurementAction } from "@/lib/actions/client";

type Photo = { url: string; publicId?: string };
type Pose = "front" | "side" | "back";
export interface Entry {
  date: string;
  weight?: number;
  bodyFat?: number;
  chest?: number;
  waist?: number;
  arms?: number;
  thighs?: number;
  photos?: { front?: Photo; side?: Photo; back?: Photo };
}

export function ProgressView({ history }: { history: Entry[] }) {
  const { t, locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);

  const weightSeries = history
    .filter((h) => typeof h.weight === "number")
    .map((h) => ({ label: new Date(h.date).toLocaleDateString("en", { month: "short", day: "numeric" }), value: h.weight as number }));

  const latest = history[history.length - 1];
  const first = history[0];
  const fields: { key: keyof Entry; label: string; unit: string }[] = [
    { key: "weight", label: t.client.currentWeight, unit: "kg" },
    { key: "bodyFat", label: L("نسبة الدهون", "Body fat"), unit: "%" },
    { key: "chest", label: L("الصدر", "Chest"), unit: "cm" },
    { key: "waist", label: L("الخصر", "Waist"), unit: "cm" },
    { key: "arms", label: L("الذراع", "Arms"), unit: "cm" },
    { key: "thighs", label: L("الفخذ", "Thighs"), unit: "cm" },
  ];

  const photoEntries = history.filter((h) => h.photos && (h.photos.front || h.photos.side || h.photos.back)).reverse();

  return (
    <div className="space-y-6">
      <PageHeader title={t.dashboard.clientNav.progress} description={L("صوّر نفسك واكتب وزنك، والكابتن هيتابع معاك.", "Snap a photo and log your weight — your coach follows along.")} />

      <QuickCheckin />

      <ProgressCompare entries={history} />

      {weightSeries.length > 1 && (
        <Card>
          <CardHeader><CardTitle className="text-base">{t.client.weightTrend}</CardTitle></CardHeader>
          <CardContent><LineTrend data={weightSeries} xKey="label" yKey="value" height={240} /></CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map((f) => {
            const cur = latest?.[f.key] as number | undefined;
            const start = first?.[f.key] as number | undefined;
            const change = cur != null && start != null ? +(cur - start).toFixed(1) : null;
            if (cur == null) return null;
            const down = (change ?? 0) <= 0;
            return (
              <Card key={String(f.key)}>
                <CardContent className="flex items-center justify-between p-5">
                  <div><p className="text-sm text-muted-foreground">{f.label}</p><p className="text-xl font-bold">{cur}<span className="text-sm font-normal text-muted-foreground"> {f.unit}</span></p></div>
                  {change != null && change !== 0 && <Badge variant={down ? "success" : "secondary"} className="gap-1">{down ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}{Math.abs(change)}</Badge>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {photoEntries.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">{L("كل المتابعات", "All check-ins")}</h2>
          <div className="space-y-3">
            {photoEntries.map((e, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-medium" dir="ltr">{new Date(e.date).toISOString().slice(0, 10)}</CardTitle>
                  {typeof e.weight === "number" && <Badge variant="secondary" dir="ltr">{e.weight} kg</Badge>}
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  {(["front", "side", "back"] as const).map((pos) => {
                    const p = e.photos?.[pos];
                    if (!p) return null;
                    return <Image key={pos} src={p.url} alt={pos} width={120} height={160} className="h-36 w-auto rounded-lg object-cover" />;
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** One-tap check-in: a photo + the current weight. Extra measurements are optional. */
function QuickCheckin() {
  const { t, locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [weight, setWeight] = useState("");
  const [more, setMore] = useState(false);
  const [extra, setExtra] = useState({ bodyFat: "", chest: "", waist: "", arms: "", thighs: "" });
  const [photos, setPhotos] = useState<Partial<Record<Pose, Photo>>>({});
  const poseLabel = (p: Pose) => L({ front: "أمامي", side: "جانبي", back: "خلفي" }[p], p);

  const canSave = !!weight || Object.keys(photos).length > 0;

  function save() {
    startSaving(async () => {
      const num = (x: string) => (x ? Number(x) : undefined);
      const res = await addMeasurementAction({
        weight: num(weight),
        bodyFat: num(extra.bodyFat), chest: num(extra.chest), waist: num(extra.waist), arms: num(extra.arms), thighs: num(extra.thighs),
        photos,
      });
      if (res.ok) {
        setWeight(""); setPhotos({}); setExtra({ bodyFat: "", chest: "", waist: "", arms: "", thighs: "" }); setMore(false);
        toast.success(L("اتسجلت المتابعة — الكابتن هيشوفها", "Check-in saved — your coach will see it"));
        router.refresh();
      } else {
        toast.error(L("حصلت مشكلة، جرب تاني", "Something went wrong, try again"));
      }
    });
  }

  const slot = (pos: Pose, big = false) => {
    const p = photos[pos];
    return (
      <div className={big ? "w-36 shrink-0" : "w-20 shrink-0"}>
        <div className={`relative overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted ${big ? "aspect-[3/4]" : "aspect-[3/4]"}`}>
          {p ? (
            <>
              <Image src={p.url} alt={pos} fill sizes="150px" className="object-cover" />
              <button type="button" onClick={() => setPhotos((s) => { const n = { ...s }; delete n[pos]; return n; })} className="absolute end-1 top-1 rounded-full bg-black/70 p-1 text-white" aria-label={t.common.delete}>
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-1">
              {big && <Camera className="h-7 w-7 text-muted-foreground" />}
              <CloudinaryUpload kind="progress" iconOnly onUploaded={(url, publicId) => setPhotos((s) => ({ ...s, [pos]: { url, publicId } }))} />
            </div>
          )}
        </div>
        <p className="mt-1 text-center text-xs text-muted-foreground">{poseLabel(pos)}</p>
      </div>
    );
  };

  return (
    <Card className="border-primary/40">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Camera className="h-4 w-4 text-primary" />{L("متابعة جديدة", "New check-in")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          {slot("front", true)}
          <div className="min-w-[10rem] flex-1 space-y-3">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><Scale className="h-4 w-4" />{L("وزنك النهارده (كجم)", "Today's weight (kg)")}</Label>
              <Input type="number" inputMode="decimal" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="75" className="h-12 text-lg" dir="ltr" />
            </div>
            <Button onClick={save} disabled={saving || !canSave} className="h-11 w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {L("سجّل المتابعة", "Save check-in")}
            </Button>
          </div>
        </div>

        <button type="button" onClick={() => setMore((m) => !m)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronDown className={`h-4 w-4 transition ${more ? "rotate-180" : ""}`} />
          {L("صور وقياسات أكتر (اختياري)", "More photos & measurements (optional)")}
        </button>

        {more && (
          <div className="space-y-4">
            <div className="flex gap-3">{slot("side")}{slot("back")}</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {([
                ["bodyFat", L("نسبة الدهون %", "Body fat %")],
                ["chest", L("الصدر (سم)", "Chest (cm)")],
                ["waist", L("الخصر (سم)", "Waist (cm)")],
                ["arms", L("الذراع (سم)", "Arms (cm)")],
                ["thighs", L("الفخذ (سم)", "Thighs (cm)")],
              ] as const).map(([k, label]) => (
                <div key={k} className="space-y-1.5">
                  <Label>{label}</Label>
                  <Input type="number" inputMode="decimal" value={extra[k]} onChange={(e) => setExtra((s) => ({ ...s, [k]: e.target.value }))} dir="ltr" />
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
