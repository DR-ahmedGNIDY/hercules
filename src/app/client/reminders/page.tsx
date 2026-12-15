import { requireRole } from "@/lib/auth/session";
import { getTodayHabits, listClientReminders } from "@/lib/services/reminders";
import { RemindersView } from "./reminders-view";

export const dynamic = "force-dynamic";

export default async function ClientRemindersPage() {
  const session = await requireRole("client");
  const [reminders, today] = await Promise.all([
    listClientReminders(session.user.id),
    getTodayHabits(session.user.id),
  ]);
  return <RemindersView reminders={reminders} today={today} />;
}
