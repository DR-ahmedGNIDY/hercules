"use client";

import { useState } from "react";
import { Download, Share, SquarePlus, Smartphone, CheckCircle2, Apple, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";
import { usePwaInstall } from "@/lib/pwa/use-pwa-install";

export function InstallGuide() {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const { platform, runningAsApp: standalone, installed, install: promptInstall } = usePwaInstall();
  const [showManual, setShowManual] = useState(false);

  async function install() {
    const outcome = await promptInstall();
    if (outcome !== "accepted") setShowManual(true);
  }

  // Both guides always show, stacked; the visitor's own device comes first.
  const iosFirst = platform === "ios";

  return (
    <section className="py-14 md:py-20">
      <div className="container max-w-4xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-1.5 text-sm font-medium">
            <Smartphone className="h-4 w-4 text-primary" />
            {L("تطبيق HERCULES", "HERCULES app")}
          </span>
          <h1 className="text-headline mt-5">{L("ثبّت التطبيق على موبايلك", "Install the app on your phone")}</h1>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            {L(
              "تمارينك ونظامك الغذائي ومتابعتك مع الكابتن في مكان واحد — بيفتح على تسجيل الدخول على طول.",
              "Your workouts, nutrition and coach follow-up in one place — opens straight to sign-in.",
            )}
          </p>
        </div>

        {standalone && (
          <div className="mx-auto mt-8 flex max-w-xl items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            {L("التطبيق متثبّت عندك بالفعل وإنت فاتحه دلوقتي.", "The app is already installed — you're using it now.")}
          </div>
        )}

        <div className="mt-10 flex flex-col gap-6">
            <article className="rounded-3xl border border-border/60 bg-card p-6 shadow-soft md:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Smartphone className="h-6 w-6" />
                </span>
                <h2 className="text-xl font-semibold">{L("أندرويد", "Android")}</h2>
              </div>

              {installed ? (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                  {L("تم تثبيت التطبيق — هتلاقي أيقونته على الشاشة الرئيسية.", "Installed — find the icon on your home screen.")}
                </div>
              ) : (
                <Button size="lg" className="mt-6 w-full" onClick={install} disabled={platform === null}>
                  <Download className="h-5 w-5" />
                  {L("تثبيت التطبيق", "Install the app")}
                </Button>
              )}

              {showManual && !installed && (
                <div className="mt-6">
                  <p className="text-sm font-medium">
                    {L("لو زرار التثبيت ماظهرش أو مااشتغلش، ثبّته يدوي:", "If the button doesn't work, install it manually:")}
                  </p>
                  <ol className="mt-4 space-y-3 text-sm leading-relaxed">
                    <Step n={1}>
                      {L("افتح الموقع من متصفح ", "Open this site in ")}
                      <b>Chrome</b>.
                    </Step>
                    <Step n={2}>
                      {L("دوس على القايمة ", "Tap the menu ")}
                      <MoreVertical className="inline h-4 w-4 align-text-bottom text-primary" aria-hidden />
                      {L(" فوق.", " at the top.")}
                    </Step>
                    <Step n={3}>
                      {L("اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»، وبعدين «تثبيت».", "Choose “Install app” or “Add to Home screen”, then Install.")}
                    </Step>
                    <Step n={4}>{L("افتح أيقونة HERCULES وسجّل دخولك.", "Open the HERCULES icon and sign in.")}</Step>
                  </ol>
                </div>
              )}
            </article>

            <article className={cn("rounded-3xl border border-border/60 bg-card p-6 shadow-soft md:p-8", iosFirst && "order-first")}>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Apple className="h-6 w-6" />
                </span>
                <h2 className="text-xl font-semibold">{L("آيفون", "iPhone")}</h2>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                {L(
                  "على الآيفون التطبيق بيتثبّت من المتصفح نفسه ويشتغل زي أي تطبيق على الشاشة الرئيسية.",
                  "On iPhone the app installs from the browser and runs like any app on your home screen.",
                )}
              </p>

              <ol className="mt-6 space-y-3 text-sm leading-relaxed">
                <Step n={1}>
                  {L("افتح الموقع من متصفح ", "Open this site in ")}
                  <b>Safari</b>
                  {L(" (مش من إنستجرام أو فيسبوك).", " (not inside Instagram or Facebook).")}
                </Step>
                <Step n={2}>
                  {L("دوس على زرار المشاركة ", "Tap the Share button ")}
                  <Share className="inline h-4 w-4 align-text-bottom text-primary" aria-hidden />
                  {L(" تحت الشاشة.", " at the bottom of the screen.")}
                </Step>
                <Step n={3}>
                  {L("انزل واختار «إضافة إلى الشاشة الرئيسية» ", "Scroll and choose “Add to Home Screen” ")}
                  <SquarePlus className="inline h-4 w-4 align-text-bottom text-primary" aria-hidden />
                </Step>
                <Step n={4}>{L("دوس «إضافة» فوق على اليمين.", "Tap “Add” in the top corner.")}</Step>
                <Step n={5}>{L("هتلاقي أيقونة HERCULES على الشاشة — افتحها وسجّل دخولك.", "Find the HERCULES icon on your home screen, open it and sign in.")}</Step>
              </ol>
            </article>
        </div>
      </div>
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}
