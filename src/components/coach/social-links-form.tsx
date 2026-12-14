"use client";

import { useState, useTransition } from "react";
import { Loader2, Save, Share2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/providers/i18n-provider";
import { SOCIAL_META } from "@/components/brand/social-icons";
import { SOCIAL_KEYS, type SocialLinks } from "@/lib/social";
import { updateSocialLinksAction } from "@/lib/actions/social-links";

/** Coach-editable links to their social pages (empty = icon hidden on the site and app). */
export function SocialLinksForm({ initial }: { initial: SocialLinks }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const [links, setLinks] = useState<SocialLinks>(initial);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function save() {
    setMsg(null);
    startTransition(async () => {
      const res = await updateSocialLinksAction(links);
      if (res.ok) {
        if (res.data) setLinks(res.data);
        setMsg({ ok: true, text: L("اتحفظت اللينكات وظهرت في الموقع والتطبيق.", "Saved — now showing on the site and app.") });
      } else {
        setMsg({ ok: false, text: res.error });
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Share2 className="h-4 w-4 text-primary" />
          {L("صفحات السوشيال ميديا", "Social media")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {L("اللينكات دي بتظهر كأيقونات في الموقع والتطبيق. سيب الخانة فاضية عشان تخفي الأيقونة.", "These show as icons on the site and in the app. Leave a field empty to hide its icon.")}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_KEYS.map((k) => {
            const { label, Icon } = SOCIAL_META[k];
            return (
              <div key={k} className="space-y-2">
                <Label htmlFor={`social-${k}`} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  {label}
                </Label>
                <Input
                  id={`social-${k}`}
                  dir="ltr"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={links[k]}
                  onChange={(e) => setLinks((s) => ({ ...s, [k]: e.target.value }))}
                />
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {msg && (
            <p role="status" className={msg.ok ? "text-sm text-primary" : "text-sm text-destructive"}>
              {msg.text}
            </p>
          )}
          <Button onClick={save} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {L("حفظ اللينكات", "Save links")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
