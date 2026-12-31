"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, Loader2, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n } from "@/components/providers/i18n-provider";
import { reportConversationAction, setBlockedAction } from "@/lib/actions/messages";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";
import { REPORT_REASON_LABELS } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";

/** Report / block menu in the chat header (required by Google Play for 1:1 chat). */
export function ChatSafetyMenu({ conversationId, peerName, blockedByMe }: { conversationId: string; peerName: string; blockedByMe: boolean }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  function show(which: "report" | "block") {
    setReason(null);
    setDetails("");
    setSent(false);
    setError(false);
    setOpen(which);
  }

  function setBlocked(blocked: boolean) {
    setError(false);
    start(async () => {
      const res = await setBlockedAction(conversationId, blocked);
      if (!res.ok) return setError(true);
      setOpen(null);
      router.refresh();
    });
  }

  function report() {
    if (!reason) return;
    setError(false);
    start(async () => {
      const res = await reportConversationAction(conversationId, { reason, details });
      if (res.ok) setSent(true);
      else setError(true);
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="ms-auto" aria-label={L("خيارات المحادثة", "Chat options")}>
            <MoreVertical className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => show("report")}>
            <Flag className="h-4 w-4" />
            {L("إبلاغ عن المحادثة", "Report conversation")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => (blockedByMe ? setBlocked(false) : show("block"))}>
            <Ban className="h-4 w-4" />
            {blockedByMe ? L("إلغاء الحظر", "Unblock") : L("حظر", "Block")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent>
          {open === "block" ? (
            <>
              <DialogHeader>
                <DialogTitle>{L(`تحظر ${peerName}؟`, `Block ${peerName}?`)}</DialogTitle>
                <DialogDescription>
                  {L("محدش فيكم هيقدر يبعت رسايل للتاني لحد ما تلغي الحظر. برنامجك ونظامك مش هيتأثروا.", "Neither of you can send messages until you unblock. Workout and nutrition plans are not affected.")}
                </DialogDescription>
              </DialogHeader>
              <Failed show={error} text={L("محصلش حظر. جرّب تاني.", "Could not block. Try again.")} />
              <Button variant="destructive" onClick={() => setBlocked(true)} disabled={pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {L("حظر", "Block")}
              </Button>
            </>
          ) : sent ? (
            <>
              <DialogHeader>
                <DialogTitle>{L("البلاغ وصل", "Report sent")}</DialogTitle>
                <DialogDescription>
                  {L("إدارة المنصة هتراجعه. الطرف التاني مش هيعرف إنك بلّغت.", "The platform's administrators will review it. The other person is not told.")}
                </DialogDescription>
              </DialogHeader>
              {!blockedByMe && (
                <Button variant="outline" onClick={() => show("block")}>
                  {L("حظر كمان", "Block as well")}
                </Button>
              )}
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{L("إبلاغ عن المحادثة", "Report conversation")}</DialogTitle>
                <DialogDescription>
                  {L("آخر 20 رسالة هتتبعت لإدارة المنصة مع البلاغ.", "The last 20 messages are sent to the platform's administrators with the report.")}
                </DialogDescription>
              </DialogHeader>
              <div role="radiogroup" aria-label={L("السبب", "Reason")} className="space-y-2">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={reason === r}
                    onClick={() => setReason(r)}
                    className={cn("w-full rounded-xl border px-4 py-3 text-start text-sm", reason === r ? "border-primary bg-primary/10 font-medium" : "hover:bg-accent")}
                  >
                    {REPORT_REASON_LABELS[r][locale]}
                  </button>
                ))}
              </div>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={1000}
                rows={3}
                aria-label={L("تفاصيل", "Details")}
                placeholder={L("تفاصيل أكتر (اختياري)", "More details (optional)")}
                className="w-full rounded-xl border bg-background px-3 py-2 text-base md:text-sm"
              />
              <Failed show={error} text={L("البلاغ ماتبعتش. جرّب تاني.", "The report was not sent. Try again.")} />
              <Button onClick={report} disabled={!reason || pending}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                {L("ابعت البلاغ", "Send report")}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Failed({ show, text }: { show: boolean; text: string }) {
  return show ? <p role="alert" className="text-sm text-destructive">{text}</p> : null;
}
