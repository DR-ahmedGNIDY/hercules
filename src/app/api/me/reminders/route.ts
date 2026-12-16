import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUpcomingSchedule } from "@/lib/services/reminders";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

/**
 * The signed-in client's upcoming water / vitamin reminders (next 7 days), for
 * the Android app to schedule as local notifications. Session-scoped: a user
 * only ever gets their own schedule.
 */
export async function GET() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id) return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  if (user.role !== "client") return NextResponse.json({ ok: true, schedule: [] });
  const schedule = await getUpcomingSchedule(user.id, new Date(), 7, 120, await getLocale());
  return NextResponse.json({ ok: true, schedule }, { headers: { "Cache-Control": "no-store" } });
}
