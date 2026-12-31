"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Flag } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/components/providers/i18n-provider";
import { resolveReportAction } from "@/lib/actions/messages";
import type { ReportReason } from "@/lib/constants";
import { REPORT_REASON_LABELS } from "@/lib/i18n/labels";

export interface ReportItem {
  id: string;
  coach: string;
  client: string;
  reporterRole: "coach" | "client";
  reason: ReportReason;
  details?: string;
  messages: { senderRole: "coach" | "client"; text?: string; images: string[]; at: string }[];
  resolved: boolean;
  createdAt: string;
}

export function ReportsView({ reports }: { reports: ReportItem[] }) {
  const { t, locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [pending, start] = useTransition();
  const when = (d: string) => new Date(d).toLocaleString(locale === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  const open = reports.filter((r) => !r.resolved).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.dashboard.adminNav.reports} description={L(`${open} محتاج مراجعة`, `${open} to review`)} />
      {reports.length === 0 && <EmptyState icon={Flag} title={L("مفيش بلاغات", "No reports")} />}
      <div className="space-y-4">
        {reports.map((r) => (
          <Card key={r.id} className={r.resolved ? "opacity-60" : undefined}>
            <CardContent className="space-y-3 p-5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{REPORT_REASON_LABELS[r.reason][locale]}</Badge>
                <span className="text-muted-foreground">{when(r.createdAt)}</span>
              </div>
              <p>
                {r.reporterRole === "client"
                  ? L(`العميل ${r.client} بلّغ عن المدرب ${r.coach}`, `Client ${r.client} reported coach ${r.coach}`)
                  : L(`المدرب ${r.coach} بلّغ عن العميل ${r.client}`, `Coach ${r.coach} reported client ${r.client}`)}
              </p>
              {r.details && <p className="rounded-xl bg-muted/60 p-3">{r.details}</p>}
              <details>
                <summary className="cursor-pointer font-medium">{L(`آخر الرسايل (${r.messages.length})`, `Latest messages (${r.messages.length})`)}</summary>
                <ul className="mt-2 space-y-2 border-s-2 ps-3">
                  {r.messages.map((m, i) => (
                    <li key={i}>
                      <b>{m.senderRole === "coach" ? r.coach : r.client}</b>{" "}
                      <span className="text-xs text-muted-foreground">{when(m.at)}</span>
                      {m.text && <p>{m.text}</p>}
                      {m.images.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer" className="me-3 text-primary underline">
                          {L("صورة", "Image")}
                        </a>
                      ))}
                    </li>
                  ))}
                </ul>
              </details>
              {!r.resolved && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => start(async () => { await resolveReportAction(r.id); router.refresh(); })}
                >
                  <Check className="h-4 w-4" />
                  {L("تمت المراجعة", "Mark reviewed")}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
