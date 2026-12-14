"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, Camera, Search, TrendingDown, TrendingUp, User } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProgressCompare, type CompareEntry } from "@/components/progress/progress-compare";
import { useI18n } from "@/components/providers/i18n-provider";
import type { ClientProgressGroup } from "@/lib/services/progress";

const POSES = ["front", "side", "back"] as const;
const coverOf = (e?: CompareEntry) => (e ? POSES.map((p) => e.photos?.[p]?.url).find(Boolean) : undefined);
const fmt = (d: string) => new Date(d).toISOString().slice(0, 10);

export function PhotosView({ groups, initialClient }: { groups: ClientProgressGroup[]; initialClient?: string }) {
  const { t, locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | undefined>(
    initialClient && groups.some((g) => g.clientId === initialClient) ? initialClient : undefined,
  );

  const shown = useMemo(
    () => groups.filter((g) => g.clientName.toLowerCase().includes(q.trim().toLowerCase())),
    [groups, q],
  );
  const open = groups.find((g) => g.clientId === openId);

  return (
    <div>
      <PageHeader
        title={t.dashboard.coachNav.progressPhotos}
        description={L("كل متابعات عملائك في مكان واحد — أول صورة جنب آخر صورة.", "All your clients' check-ins in one place — first photo next to the latest.")}
      />

      {groups.length === 0 ? (
        <EmptyState icon={Camera} title={L("مفيش متابعات لسه", "No check-ins yet")} description={L("أول ما العملاء يرفعوا صورة أو وزن هتظهر هنا.", "They appear here once clients log a photo or weight.")} />
      ) : (
        <>
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("دور على عميل…", "Search a client…")} className="ps-9" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((g) => {
              const photoEntries = g.entries.filter((e) => coverOf(e));
              const before = coverOf(photoEntries[0]);
              const after = photoEntries.length > 1 ? coverOf(photoEntries[photoEntries.length - 1]) : undefined;
              const weights = g.entries.filter((e) => typeof e.weight === "number");
              const w0 = weights[0]?.weight;
              const w1 = weights[weights.length - 1]?.weight;
              const diff = weights.length > 1 && w0 != null && w1 != null ? +(w1 - w0).toFixed(1) : null;
              return (
                <Card key={g.clientId} className="overflow-hidden">
                  <button type="button" onClick={() => setOpenId(g.clientId)} className="block w-full text-start">
                    <div className="grid grid-cols-2 gap-0.5 bg-muted">
                      {[before, after].map((src, i) => (
                        <div key={i} className="relative aspect-[3/4]">
                          {src ? (
                            <Image src={src} alt="" fill sizes="(max-width:640px) 50vw, 200px" className="object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                              {i === 0 ? <Camera className="h-6 w-6" /> : L("مستني صورة تانية", "Awaiting 2nd photo")}
                            </div>
                          )}
                          <span className="absolute start-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {i === 0 ? L("قبل", "Before") : L("بعد", "After")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </button>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{g.clientName}</p>
                        <p className="text-xs text-muted-foreground">
                          {L("آخر متابعة", "Last check-in")}: <span dir="ltr">{fmt(g.lastDate)}</span> · {L(`${g.entries.length} تسجيل`, `${g.entries.length} entries`)}
                        </p>
                      </div>
                      {diff != null && (
                        <Badge variant={diff <= 0 ? "success" : "secondary"} className="shrink-0 gap-1" dir="ltr">
                          {diff <= 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                          {diff > 0 ? "+" : ""}{diff} kg
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => setOpenId(g.clientId)}>
                        <ArrowLeftRight className="h-4 w-4" />{L("قارن", "Compare")}
                      </Button>
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/coach/clients/${g.clientId}`}><User className="h-4 w-4" />{L("الملف", "Profile")}</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(undefined)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>{open?.clientName}</DialogTitle></DialogHeader>
          {open && <ProgressCompare key={open.clientId} entries={open.entries} className="border-0 shadow-none" />}
          {open && (
            <div className="space-y-2">
              <p className="text-sm font-medium">{L("كل التسجيلات", "All entries")}</p>
              <div className="divide-y rounded-lg border">
                {[...open.entries].reverse().map((e, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded bg-muted">
                      {coverOf(e) ? <Image src={coverOf(e)!} alt="" fill sizes="44px" className="object-cover" /> : <Camera className="m-auto mt-4 h-4 w-4 text-muted-foreground" />}
                    </div>
                    <span className="text-sm" dir="ltr">{fmt(e.date)}</span>
                    {typeof e.weight === "number" && <Badge variant="secondary" className="ms-auto" dir="ltr">{e.weight} kg</Badge>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
