"use client";

import { BellRing } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { RemindersManager } from "@/components/reminders/reminders-manager";
import { TodayHabitsCard } from "@/components/reminders/today-habits";
import { useI18n } from "@/components/providers/i18n-provider";
import type { ReminderDTO, TodayHabits } from "@/lib/services/reminders";

export function RemindersView({ reminders, today }: { reminders: ReminderDTO[]; today: TodayHabits }) {
  const { locale } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={L("تذكيراتي", "My reminders")}
        description={L("المياه والفيتامينات — هيوصلك إشعار في كل ميعاد.", "Water & vitamins — you'll get a notification at each time.")}
      />
      <TodayHabitsCard today={today} />
      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><BellRing className="h-5 w-5" />{L("المواعيد", "Schedule")}</h2>
        <RemindersManager reminders={reminders} mode={{ as: "client" }} />
        <p className="text-xs text-muted-foreground">
          {L("عشان الإشعار يوصلك والموقع مقفول، فعّل الإشعارات من صفحة الملف الشخصي.", "To get notified while the site is closed, enable notifications from your profile page.")}
        </p>
      </div>
    </div>
  );
}
