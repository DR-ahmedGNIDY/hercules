import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runDueReminders } from "@/lib/services/reminders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Sends every water / vitamin reminder that is due now. Call it every
 * 5–10 minutes from a scheduler (cron-job.org, Vercel Cron, …) with header
 * `Authorization: Bearer <CRON_SECRET>`. Idempotent — a slot is sent once.
 */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const got = req.headers.get("authorization") ?? "";
  const a = Buffer.from(got);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await runDueReminders();
  return NextResponse.json({ ok: true, ...result });
}

export const GET = handle;
export const POST = handle;
