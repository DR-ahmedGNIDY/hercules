"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MessageCircle, Trash2 } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTACT } from "@/config/site-content";
import { deleteOwnAccountAction } from "@/lib/actions/account-deletion";

export function DeleteAccountView({ viewer, name }: { viewer: "guest" | "client" | "staff"; name: string }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const wa = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(
    L("مرحبا كابتن، عايز أحذف حسابي وكل بياناتي من HERCULES. رقم الموبايل المسجّل: ", "Hi coach, please delete my HERCULES account and all my data. My registered phone number: "),
  )}`;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const failed = L("الحذف ما تمّش. اتأكد من الإنترنت وجرّب تاني.", "The account was not deleted. Check your connection and try again.");
      try {
        const res = await deleteOwnAccountAction({ phone: viewer === "guest" ? phone : undefined, password });
        if (res.ok) return setDone(true);
        setError(
          res.code === "WRONG_CREDENTIALS"
            ? viewer === "guest"
              ? L("رقم الموبايل أو كلمة المرور غلط.", "Wrong phone number or password.")
              : L("كلمة المرور غلط.", "Wrong password.")
            : res.code === "RATE_LIMITED"
              ? L("محاولات كتير. استنى ربع ساعة وجرّب تاني.", "Too many attempts. Wait 15 minutes and try again.")
              : failed,
        );
      } catch {
        setError(failed);
      }
    });
  }

  if (done) {
    return (
      <div role="status" className="py-10 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
        <h1 className="mt-5 text-2xl font-bold">{L("حسابك اتحذف", "Your account is deleted")}</h1>
        <p className="mt-2 text-muted-foreground">{L("كل بياناتك وصورك اتمسحت نهائياً.", "All of your data and photos were permanently removed.")}</p>
        {/* A full load, so nothing of the old session stays in memory. */}
        <Button type="button" variant="outline" className="mt-6" onClick={() => window.location.assign("/")}>
          {L("الصفحة الرئيسية", "Home page")}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">{L("حذف حساب HERCULES – Coaching", "Delete your HERCULES – Coaching account")}</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        {L("الحذف فوري ونهائي، ومش هنقدر نرجّع أي حاجة بعده.", "Deletion is immediate and permanent. Nothing can be restored afterwards.")}
      </p>

      <h2 className="mt-8 font-semibold">{L("اللي هيتمسح", "What gets deleted")}</h2>
      <ul className="mt-3 list-disc space-y-1.5 ps-5 text-muted-foreground marker:text-primary">
        <li>{L("الاسم ورقم الموبايل وبيانات الدخول", "Your name, phone number and sign-in details")}</li>
        <li>{L("الاستمارة والبيانات الصحية والقياسات", "Your questionnaire, health data and measurements")}</li>
        <li>{L("صور التقدّم والرسايل", "Your progress photos and messages")}</li>
        <li>{L("برامج التمرين والتغذية وسجلاتها والتذكيرات", "Your workout and nutrition plans, their logs, and reminders")}</li>
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        {L("ممكن تفضل نسخ مؤقتة في النسخ الاحتياطية لشركات الاستضافة لحد ما تتمسح تلقائياً. ", "Temporary copies may remain in our hosting providers' backups until they expire. ")}
        <Link href="/privacy" className="text-primary underline underline-offset-4">{L("سياسة الخصوصية", "Privacy policy")}</Link>
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        {L("لو اشتراكك لسه شغال، الحذف بينهيه. كلّم الكابتن الأول لو عندك سؤال عن المبلغ المدفوع.", "If your subscription is still active, deletion ends it. Talk to the coach first if you have a question about what you paid.")}
      </p>

      {viewer === "staff" ? (
        <p className="mt-8 rounded-2xl bg-muted p-5">
          {L("الصفحة دي لحسابات العملاء. لحذف حساب مدرب أو عضو فريق تواصل مع إدارة المنصة.", "This page is for client accounts. To delete a coach or team account, contact the platform team.")}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          {viewer === "guest" ? (
            <div className="space-y-2">
              <Label htmlFor="del-phone">{L("رقم الموبايل المسجّل", "Registered phone number")}</Label>
              <Input id="del-phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          ) : (
            <p>
              {L("الحساب:", "Account:")} <bdi className="font-semibold">{name}</bdi>
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="del-password">{L("كلمة المرور", "Password")}</Label>
            <Input id="del-password" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--destructive))]" checked={sure} onChange={(e) => setSure(e.target.checked)} />
            {L("فاهم إن حسابي وكل بياناتي هيتمسحوا نهائياً.", "I understand that my account and all my data will be permanently deleted.")}
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="destructive" size="lg" className="w-full" disabled={!sure || busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {L("احذف حسابي نهائياً", "Delete my account permanently")}
          </Button>
        </form>
      )}

      <div className="mt-8 text-sm text-muted-foreground">
        <p>{L("ناسي كلمة المرور؟ ابعت طلب الحذف من رقمك المسجّل على واتساب.", "Forgot your password? Send the deletion request on WhatsApp from your registered number.")}</p>
        <Button asChild variant="outline" className="mt-3">
          <a href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="h-4 w-4" />
            {L("اطلب الحذف على واتساب", "Request deletion on WhatsApp")}
          </a>
        </Button>
      </div>
    </div>
  );
}
