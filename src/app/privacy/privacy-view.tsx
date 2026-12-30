"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { POLICY_INTRO, POLICY_SECTIONS, POLICY_UPDATED } from "@/config/privacy-policy";

export function PrivacyView() {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const updated = new Date(`${POLICY_UPDATED}T12:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <article>
      <h1 className="text-3xl font-bold">{L("سياسة الخصوصية", "Privacy policy")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {L("آخر تحديث:", "Last updated:")} {updated}
      </p>
      <p className="mt-6 leading-relaxed">{POLICY_INTRO[locale]}</p>

      {POLICY_SECTIONS.map((s) => (
        <section key={s.id} id={s.id} className="mt-10">
          <h2 className="text-xl font-semibold">{s.title[locale]}</h2>
          {s.items && (
            <ul className="mt-3 list-disc space-y-2 ps-5 leading-relaxed text-muted-foreground marker:text-primary">
              {s.items.map((it) => (
                <li key={it.en}>{it[locale]}</li>
              ))}
            </ul>
          )}
          {s.body?.map((p) => (
            <p key={p.en} className="mt-3 leading-relaxed text-muted-foreground">
              {p[locale]}
            </p>
          ))}
          {s.id === "rights" && (
            <Button asChild variant="outline" className="mt-4">
              <Link href="/delete-account">{L("صفحة حذف الحساب", "Delete account page")}</Link>
            </Button>
          )}
        </section>
      ))}
    </article>
  );
}
