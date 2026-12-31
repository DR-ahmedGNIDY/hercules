"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { TERMS_SECTIONS, TERMS_UPDATED } from "@/config/terms";

export function TermsView() {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const updated = new Date(`${TERMS_UPDATED}T12:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <article>
      <h1 className="text-3xl font-bold">{L("شروط الاستخدام", "Terms of use")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {L("آخر تحديث:", "Last updated:")} {updated}
      </p>
      {TERMS_SECTIONS.map((s) => (
        <section key={s.id} id={s.id} className="mt-10">
          <h2 className="text-xl font-semibold">{s.title[locale]}</h2>
          <ul className="mt-3 list-disc space-y-2 ps-5 leading-relaxed text-muted-foreground marker:text-primary">
            {s.items.map((it) => (
              <li key={it.en}>{it[locale]}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
