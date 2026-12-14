"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ImageIcon,
  Images,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CloudinaryUpload } from "@/components/media/cloudinary-upload";
import { toast } from "@/components/ui/toast";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  addCoachPhotoAction,
  deleteTransformationAction,
  moveCoachPhotoAction,
  moveTransformationAction,
  removeCoachPhotoAction,
  saveTransformationAction,
  setBannerAction,
  setTransformationVisibilityAction,
  type TransformationFormInput,
} from "@/lib/actions/site-content";
import { formatDuration, formatWeightChange } from "@/lib/site-format";
import { cn } from "@/lib/utils";
import type { SiteContentDTO, TransformationDTO } from "@/lib/services/site-content";

type Result = { ok: boolean; error?: string };

/** Runs a server action, reports errors, and refreshes the page data. */
function useRunner() {
  const router = useRouter();
  const { locale } = useI18n();
  const [isPending, startTransition] = useTransition();
  function run(fn: () => Promise<Result>, success?: string) {
    return new Promise<boolean>((resolve) => {
      startTransition(async () => {
        const res = await fn();
        if (!res.ok) toast.error(res.error ?? (locale === "ar" ? "حدث خطأ" : "Something went wrong"));
        else if (success) toast.success(success);
        router.refresh();
        resolve(res.ok);
      });
    });
  }
  return { run, isPending };
}

export function WebsiteView({ content, defaultBanner }: { content: SiteContentDTO; defaultBanner: string }) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);

  return (
    <div>
      <PageHeader
        title={L("التحكم في الويب سايت", "Website control")}
        description={L(
          "غيّر صورة البانر وصور المدرب وتحولات العملاء اللي بتظهر في الموقع. أي تعديل بيظهر فوراً.",
          "Change the banner, coach photos and client transformations shown on the site. Edits go live immediately.",
        )}
      >
        <Button asChild variant="outline">
          <a href="/" target="_blank" rel="noopener">
            <Eye className="h-4 w-4" />
            {L("شوف الموقع", "View site")}
          </a>
        </Button>
      </PageHeader>

      <Tabs dir={dir} defaultValue="transformations" className="space-y-6">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 sm:w-auto">
          <TabsTrigger value="transformations">
            <Sparkles className="me-1.5 h-4 w-4" />
            {L("تحولات العملاء", "Transformations")}
          </TabsTrigger>
          <TabsTrigger value="coach">
            <Images className="me-1.5 h-4 w-4" />
            {L("صور المدرب", "Coach photos")}
          </TabsTrigger>
          <TabsTrigger value="banner">
            <ImageIcon className="me-1.5 h-4 w-4" />
            {L("البانر", "Banner")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transformations">
          <TransformationsSection items={content.transformations} />
        </TabsContent>
        <TabsContent value="coach">
          <CoachPhotosSection photos={content.coachPhotos} />
        </TabsContent>
        <TabsContent value="banner">
          <BannerSection banner={content.banner?.url ?? null} defaultBanner={defaultBanner} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ───────────────────────── Banner ───────────────────────── */

function BannerSection({ banner, defaultBanner }: { banner: string | null; defaultBanner: string }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const { run, isPending } = useRunner();
  const current = banner ?? defaultBanner;

  return (
    <Card>
      <CardContent className="grid gap-6 p-6 md:grid-cols-[280px_1fr] md:items-start">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-3xl border border-border/60 bg-muted">
          <Image src={current} alt="" fill sizes="280px" className="object-cover object-top" />
          {isPending && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Loader2 className="h-6 w-6 animate-spin text-white" />
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">{L("صورة البانر", "Banner image")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {L(
                "الصورة الكبيرة اللي في أول الموقع وفي صفحة تسجيل الدخول. الأفضل تكون صورة طولية (عمودية) والوش في الجزء اللي فوق.",
                "The large image at the top of the site and on the sign-in page. A portrait (vertical) photo with the face near the top works best.",
              )}
            </p>
          </div>
          <Badge variant="secondary">{banner ? L("صورة مخصّصة", "Custom image") : L("الصورة الأصلية", "Default image")}</Badge>
          <div className="flex flex-wrap gap-2">
            <CloudinaryUpload
              kind="website"
              label={L("رفع بانر جديد", "Upload new banner")}
              onUploaded={(url, publicId) => run(() => setBannerAction({ url, publicId }), L("تم تحديث البانر", "Banner updated"))}
            />
            {banner && (
              <Button
                variant="ghost"
                disabled={isPending}
                onClick={() => {
                  if (window.confirm(L("ترجع للبانر الأصلي؟", "Go back to the default banner?")))
                    run(() => setBannerAction(null), L("رجعنا للبانر الأصلي", "Default banner restored"));
                }}
              >
                <RotateCcw className="h-4 w-4" />
                {L("رجوع للأصلي", "Restore default")}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Coach photos ───────────────────────── */

function CoachPhotosSection({ photos }: { photos: SiteContentDTO["coachPhotos"] }) {
  const { locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const { run, isPending } = useRunner();
  const Earlier = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Later = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {L(
            `${photos.length} صورة — بتظهر في قسم «من داخل الجيم» وبتتحرك بالجنب. أول ٣ صور بتظهر كمان في قسم «مين الكابتن».`,
            `${photos.length} photos — shown in the "Inside the gym" strip. The first 3 also appear in the "Your coach" section.`,
          )}
        </p>
        <CloudinaryUpload
          kind="website"
          label={L("إضافة صورة", "Add photo")}
          onUploaded={(url, publicId) => run(() => addCoachPhotoAction({ url, publicId }), L("تمت إضافة الصورة", "Photo added"))}
        />
      </div>

      {photos.length === 0 ? (
        <EmptyState icon={Images} title={L("مفيش صور لسه", "No photos yet")} description={L("ضيف صور للكابتن من الزرار اللي فوق.", "Add coach photos with the button above.")} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {photos.map((p, i) => (
            <div key={p.id} className="group relative aspect-[2/3] overflow-hidden rounded-2xl border border-border/60 bg-muted">
              <Image src={p.url} alt="" fill sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 50vw" className="object-cover" />
              <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold tabular-nums text-white">{i + 1}</span>
              <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1 rounded-xl bg-black/60 p-1 backdrop-blur">
                <div className="flex gap-1">
                  <IconBtn label={L("تقديم", "Move earlier")} disabled={isPending || i === 0} onClick={() => run(() => moveCoachPhotoAction(p.id, "up"))}>
                    <Earlier className="h-4 w-4" />
                  </IconBtn>
                  <IconBtn label={L("تأخير", "Move later")} disabled={isPending || i === photos.length - 1} onClick={() => run(() => moveCoachPhotoAction(p.id, "down"))}>
                    <Later className="h-4 w-4" />
                  </IconBtn>
                </div>
                <IconBtn
                  label={L("حذف", "Delete")}
                  danger
                  disabled={isPending}
                  onClick={() => {
                    if (window.confirm(L("حذف الصورة دي من الموقع؟", "Remove this photo from the site?")))
                      run(() => removeCoachPhotoAction(p.id), L("تم حذف الصورة", "Photo removed"));
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/20 disabled:opacity-30",
        danger && "hover:bg-red-500/80",
      )}
    >
      {children}
    </button>
  );
}

/* ───────────────────────── Transformations ───────────────────────── */

function TransformationsSection({ items }: { items: TransformationDTO[] }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const { run, isPending } = useRunner();
  const [editing, setEditing] = useState<TransformationDTO | "new" | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {L(
            "كل تحوّل فيه صور قبل وبعد (صورة أو اتنين لكل واحد) ومدة التمرين. الترتيب هنا هو ترتيب ظهورهم في الموقع من اليمين للشمال.",
            "Each transformation has before and after photos (one or two each) and the training duration. This order is the order on the site, right to left.",
          )}
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" />
          {L("تحوّل جديد", "New transformation")}
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Sparkles} title={L("مفيش تحولات لسه", "No transformations yet")} description={L("ضيف أول تحوّل من الزرار اللي فوق.", "Add the first one with the button above.")} />
      ) : (
        <div className="grid gap-3">
          {items.map((t, i) => {
            const duration = formatDuration(t.durationValue, t.durationUnit, locale);
            const change = formatWeightChange(t.weightBefore, t.weightAfter, locale);
            return (
              <Card key={t.id} className={cn(!t.isVisible && "opacity-60")}>
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold tabular-nums">{i + 1}</span>
                    <Thumbs label={L("قبل", "Before")} urls={t.before.map((p) => p.url)} />
                    <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground rtl:rotate-0 ltr:rotate-180" />
                    <Thumbs label={L("بعد", "After")} urls={t.after.map((p) => p.url)} accent />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{t.name || L("بدون اسم", "No name")}</span>
                      {duration ? (
                        <Badge>{duration}</Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                          {L("المدة مش محددة", "No duration")}
                        </Badge>
                      )}
                      {!t.isVisible && <Badge variant="secondary">{L("مخفي", "Hidden")}</Badge>}
                    </div>
                    {(change || t.note) && (
                      <p className="truncate text-sm text-muted-foreground">
                        {[change && <span key="c" dir="ltr" className="font-medium">{change}</span>, t.note].filter(Boolean).reduce<React.ReactNode[]>((acc, x, k) => (k ? [...acc, " · ", x] : [x]), [])}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button size="icon" variant="ghost" title={L("لفوق", "Move up")} disabled={isPending || i === 0} onClick={() => run(() => moveTransformationAction(t.id, "up"))}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title={L("لتحت", "Move down")} disabled={isPending || i === items.length - 1} onClick={() => run(() => moveTransformationAction(t.id, "down"))}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title={t.isVisible ? L("إخفاء من الموقع", "Hide from site") : L("إظهار في الموقع", "Show on site")}
                      disabled={isPending}
                      onClick={() => run(() => setTransformationVisibilityAction(t.id, !t.isVisible))}
                    >
                      {t.isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button size="icon" variant="ghost" title={L("تعديل", "Edit")} onClick={() => setEditing(t)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title={L("حذف", "Delete")}
                      className="text-destructive hover:text-destructive"
                      disabled={isPending}
                      onClick={() => {
                        if (window.confirm(L("حذف التحوّل ده نهائياً؟", "Delete this transformation permanently?")))
                          run(() => deleteTransformationAction(t.id), L("تم الحذف", "Deleted"));
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <TransformationDialog
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function Thumbs({ label, urls, accent }: { label: string; urls: string[]; accent?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex gap-1">
        {urls.map((u, i) => (
          <div key={i} className={cn("relative h-16 w-12 overflow-hidden rounded-lg border bg-muted", accent ? "border-primary/60" : "border-border/60")}>
            <Image src={u} alt="" fill sizes="48px" className="object-cover" />
          </div>
        ))}
      </div>
      <span className={cn("text-[11px] font-semibold", accent ? "text-primary" : "text-muted-foreground")}>{label}</span>
    </div>
  );
}

/* ───────── Add / edit dialog ───────── */

type Slot = { url: string; publicId?: string } | null;

const SELECT =
  "flex h-11 w-full rounded-[14px] border border-transparent bg-muted/70 px-3.5 text-base transition-colors hover:bg-muted focus-visible:border-ring/50 focus-visible:bg-background focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 md:text-sm";

function TransformationDialog({ initial, onClose }: { initial: TransformationDTO | null; onClose: () => void }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const { run, isPending } = useRunner();

  const toSlots = (list: { url: string; publicId: string }[] | undefined): [Slot, Slot] => [
    list?.[0] ? { url: list[0].url, publicId: list[0].publicId } : null,
    list?.[1] ? { url: list[1].url, publicId: list[1].publicId } : null,
  ];
  const [before, setBefore] = useState<[Slot, Slot]>(toSlots(initial?.before));
  const [after, setAfter] = useState<[Slot, Slot]>(toSlots(initial?.after));
  const [durationValue, setDurationValue] = useState(initial?.durationValue ? String(initial.durationValue) : "");
  const [durationUnit, setDurationUnit] = useState<"weeks" | "months">(initial?.durationUnit ?? "months");
  const [name, setName] = useState(initial?.name ?? "");
  const [weightBefore, setWeightBefore] = useState(initial?.weightBefore ? String(initial.weightBefore) : "");
  const [weightAfter, setWeightAfter] = useState(initial?.weightAfter ? String(initial.weightAfter) : "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [isVisible, setIsVisible] = useState(initial?.isVisible ?? true);
  const [error, setError] = useState<string | null>(null);

  const num = (v: string) => {
    const n = Number(v.replace(",", "."));
    return v.trim() === "" || !Number.isFinite(n) ? null : n;
  };

  async function submit() {
    setError(null);
    const b = before.filter(Boolean) as { url: string; publicId?: string }[];
    const a = after.filter(Boolean) as { url: string; publicId?: string }[];
    if (b.length === 0) return setError(L("ضيف صورة قبل واحدة على الأقل.", "Add at least one before photo."));
    if (a.length === 0) return setError(L("ضيف صورة بعد واحدة على الأقل.", "Add at least one after photo."));
    const d = num(durationValue);
    if (d === null || d < 1 || !Number.isInteger(d)) return setError(L("اكتب مدة التمرين (رقم صحيح).", "Enter the training duration (whole number)."));

    const payload: TransformationFormInput = {
      id: initial?.id,
      before: b,
      after: a,
      durationValue: d,
      durationUnit,
      name,
      weightBefore: num(weightBefore),
      weightAfter: num(weightAfter),
      note,
      isVisible,
    };
    const ok = await run(() => saveTransformationAction(payload), initial ? L("تم حفظ التعديل", "Saved") : L("تمت إضافة التحوّل", "Transformation added"));
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? L("تعديل التحوّل", "Edit transformation") : L("تحوّل جديد", "New transformation")}</DialogTitle>
          <DialogDescription>
            {L("صورة أو صورتين قبل، وصورة أو صورتين بعد لنفس الشخص.", "One or two before photos and one or two after photos of the same person.")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-2">
          <PhotoSlots title={L("قبل", "Before")} slots={before} onChange={setBefore} />
          <PhotoSlots title={L("بعد", "After")} slots={after} onChange={setAfter} accent />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="t-duration">{L("مدة التمرين *", "Training duration *")}</Label>
            <div className="flex gap-2">
              <Input id="t-duration" inputMode="numeric" dir="ltr" className="w-24 text-center" value={durationValue} onChange={(e) => setDurationValue(e.target.value)} placeholder="3" />
              <select className={SELECT} value={durationUnit} onChange={(e) => setDurationUnit(e.target.value as "weeks" | "months")}>
                <option value="months">{L("شهور", "Months")}</option>
                <option value="weeks">{L("أسابيع", "Weeks")}</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-name">{L("اسم العميل (اختياري)", "Client name (optional)")}</Label>
            <Input id="t-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={L("مثلاً: أحمد", "e.g. Ahmed")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-wb">{L("الوزن قبل — كجم (اختياري)", "Weight before — kg (optional)")}</Label>
            <Input id="t-wb" inputMode="decimal" dir="ltr" value={weightBefore} onChange={(e) => setWeightBefore(e.target.value)} placeholder="95" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-wa">{L("الوزن بعد — كجم (اختياري)", "Weight after — kg (optional)")}</Label>
            <Input id="t-wa" inputMode="decimal" dir="ltr" value={weightAfter} onChange={(e) => setWeightAfter(e.target.value)} placeholder="80" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="t-note">{L("جملة قصيرة (اختياري)", "Short note (optional)")}</Label>
            <Input id="t-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={L("مثلاً: خسارة دهون وبناء عضل", "e.g. Fat loss and muscle gain")} />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
            {L("يظهر في الموقع", "Show on the site")}
          </label>
        </div>

        {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            {L("إلغاء", "Cancel")}
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {L("حفظ", "Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Two photo slots (main + optional second) for one side of a transformation. */
function PhotoSlots({
  title,
  slots,
  onChange,
  accent,
}: {
  title: string;
  slots: [Slot, Slot];
  onChange: (update: (prev: [Slot, Slot]) => [Slot, Slot]) => void;
  accent?: boolean;
}) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  // Functional update: an upload can finish after other edits, so never write back a stale copy.
  const set = (i: 0 | 1, v: Slot) =>
    onChange((prev) => {
      const next: [Slot, Slot] = [...prev] as [Slot, Slot];
      next[i] = v;
      // Keep the first slot filled first.
      return !next[0] && next[1] ? [next[1], null] : next;
    });
  return (
    <div className="space-y-2">
      <p className={cn("text-sm font-semibold", accent && "text-primary")}>{title}</p>
      <div className="grid grid-cols-2 gap-2">
        {([0, 1] as const).map((i) => {
          const s = slots[i];
          const optional = i === 1;
          return (
            <div key={i} className={cn("relative aspect-[3/4] overflow-hidden rounded-2xl border-2 border-dashed bg-muted/40", accent ? "border-primary/40" : "border-border")}>
              {s ? (
                <>
                  <Image src={s.url} alt="" fill sizes="160px" className="object-cover" />
                  <button
                    type="button"
                    aria-label={L("شيل الصورة", "Remove photo")}
                    onClick={() => set(i, null)}
                    className="absolute end-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center">
                  <span className="text-xs text-muted-foreground">{optional ? L("صورة تانية (اختياري)", "2nd photo (optional)") : L("صورة أساسية", "Main photo")}</span>
                  {(i === 0 || slots[0]) && (
                    <CloudinaryUpload
                      kind="website"
                      iconOnly
                      onUploaded={(url, publicId) => set(i, { url, publicId })}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
