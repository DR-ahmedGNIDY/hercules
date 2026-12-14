"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowLeftRight, Camera, CalendarDays, Scale, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

export type Pose = "front" | "side" | "back";
type Photo = { url: string; publicId?: string };
export interface CompareEntry {
  date: string;
  weight?: number;
  photos?: Partial<Record<Pose, Photo>>;
}

const POSES: Pose[] = ["front", "side", "back"];

const hasPhoto = (e: CompareEntry) => POSES.some((p) => e.photos?.[p]?.url);
const firstPose = (e: CompareEntry): Pose | undefined => POSES.find((p) => e.photos?.[p]?.url);
const fmtDate = (d: string) => new Date(d).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) =>
  Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000));

/**
 * Side-by-side before/after comparison of a client's progress check-ins.
 * Defaults to the very first photo vs the latest one; any two dates can be
 * picked. `entries` may be in any order — they are sorted by date here.
 */
export function ProgressCompare({
  entries,
  title,
  className,
}: {
  entries: CompareEntry[];
  title?: string;
  className?: string;
}) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const poseLabel = (p: Pose) => L({ front: "أمامي", side: "جانبي", back: "خلفي" }[p], p);

  const withPhotos = useMemo(
    () => [...entries].filter(hasPhoto).sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [entries],
  );

  const [aIdx, setAIdx] = useState(0);
  const [bIdx, setBIdx] = useState(Math.max(0, withPhotos.length - 1));
  const [pose, setPose] = useState<Pose | null>(null);

  if (withPhotos.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <Camera className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium">{L("مفيش صور متابعة لسه", "No progress photos yet")}</p>
          <p className="text-sm text-muted-foreground">
            {L("أول ما تتسجل صورة هتظهر هنا، ومع التانية تبدأ المقارنة.", "Photos appear here; comparison starts with the second one.")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const a = withPhotos[Math.min(aIdx, withPhotos.length - 1)];
  const b = withPhotos[Math.min(bIdx, withPhotos.length - 1)];
  const single = withPhotos.length === 1;

  // Poses both sides share; fall back to each side's own first photo.
  const shared = POSES.filter((p) => a.photos?.[p]?.url && b.photos?.[p]?.url);
  const activePose = pose && shared.includes(pose) ? pose : shared[0];
  const photoOf = (e: CompareEntry) => e.photos?.[activePose ?? firstPose(e)!] ?? e.photos?.[firstPose(e)!];

  // Weight: prefer the weight on the photo entries; else nearest logged weight.
  const weighted = [...entries].filter((e) => typeof e.weight === "number");
  const weightAt = (e: CompareEntry) => {
    if (typeof e.weight === "number") return e.weight;
    const t = +new Date(e.date);
    let best: CompareEntry | undefined;
    for (const w of weighted) if (!best || Math.abs(+new Date(w.date) - t) < Math.abs(+new Date(best.date) - t)) best = w;
    return best?.weight;
  };
  const wa = weightAt(a);
  const wb = weightAt(b);
  const diff = wa != null && wb != null ? +(wb - wa).toFixed(1) : null;
  const days = daysBetween(a.date, b.date);

  const side = (e: CompareEntry, tag: string, idx: number, onPick: (i: number) => void) => {
    const p = photoOf(e);
    const w = weightAt(e);
    return (
      <div className="min-w-0 flex-1 space-y-2">
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
          {p && <Image src={p.url} alt={tag} fill sizes="(max-width:768px) 50vw, 320px" className="object-cover" />}
          <span className="absolute start-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold text-white">{tag}</span>
          {w != null && (
            <span className="absolute bottom-2 start-2 rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground" dir="ltr">
              {w} kg
            </span>
          )}
        </div>
        {!single && (
          <select
            value={idx}
            onChange={(ev) => onPick(Number(ev.target.value))}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            dir="ltr"
            aria-label={tag}
          >
            {withPhotos.map((x, i) => (
              <option key={i} value={i}>
                {fmtDate(x.date)}{typeof x.weight === "number" ? ` — ${x.weight} kg` : ""}
              </option>
            ))}
          </select>
        )}
        {single && <p className="text-center text-xs text-muted-foreground" dir="ltr">{fmtDate(e.date)}</p>}
      </div>
    );
  };

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <ArrowLeftRight className="h-4 w-4 text-primary" />
          {title ?? L("مقارنة قبل وبعد", "Before / after")}
        </CardTitle>
        {shared.length > 1 && (
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {shared.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPose(p)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition",
                  activePose === p ? "bg-background shadow" : "text-muted-foreground",
                )}
              >
                {poseLabel(p)}
              </button>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {single ? (
          <div className="mx-auto max-w-[16rem]">
            {side(a, L("البداية", "Start"), 0, () => {})}
            <p className="mt-3 text-center text-sm text-muted-foreground">
              {L("سجّل صورة تانية عشان تبدأ المقارنة.", "Log another photo to start comparing.")}
            </p>
          </div>
        ) : (
          <>
            <div className="flex gap-3">
              {side(a, L("قبل", "Before"), aIdx, setAIdx)}
              {side(b, L("بعد", "After"), bIdx, setBIdx)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="secondary" className="gap-1">
                <CalendarDays className="h-3 w-3" />
                {L(`${days} يوم`, `${days} days`)}
              </Badge>
              {diff != null && (
                <Badge variant={diff <= 0 ? "success" : "secondary"} className="gap-1" dir="ltr">
                  {diff < 0 ? <TrendingDown className="h-3 w-3" /> : diff > 0 ? <TrendingUp className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
                  {diff > 0 ? "+" : ""}{diff} kg
                </Badge>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
