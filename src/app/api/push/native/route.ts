import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { isLocale } from "@/lib/i18n/config";
import { getChannel } from "@/lib/notifications/channels";
import { rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/security/request-context";
import { Device } from "@/models/Device";

/** The Android app's push token: registered after sign-in, dropped after sign-out. */

const deny = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

async function readToken(req: Request) {
  const body = (await req.json().catch(() => null)) as { token?: unknown; locale?: unknown; appVersion?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  return token.length >= 20 && token.length <= 4096 ? { token, body: body! } : null;
}

/** Whether the server can send at all; the app doesn't ask for permission otherwise. */
export async function GET() {
  return NextResponse.json({ enabled: !!getChannel("fcm") }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isSameOrigin(req))) return deny("FORBIDDEN", 403);
  const session = await auth();
  if (!session?.user?.id) return deny("UNAUTHORIZED", 401);
  if (!rateLimit(RATE_LIMITS.pushSubscribe, session.user.id).ok) return deny("RATE_LIMITED", 429);
  const input = await readToken(req);
  if (!input) return deny("BAD_REQUEST", 400);

  const credentialHash = hash(input.token);
  await connectToDatabase();
  // Keyed by token: when another account signs in on the same phone, the phone
  // moves to it and the previous account stops reaching it.
  await Device.findOneAndUpdate(
    { credentialHash },
    {
      $set: {
        user: session.user.id, // ownership from the session only
        platform: "android",
        transport: "fcm",
        credentials: { token: input.token },
        credentialHash,
        deviceName: "Android app",
        os: "Android",
        ...(typeof input.body.appVersion === "string" ? { appVersion: input.body.appVersion.slice(0, 40) } : {}),
        ...(isLocale(input.body.locale as string) ? { locale: input.body.locale as string } : {}),
        lastSeenAt: new Date(),
        disabledAt: null,
        failureCount: 0,
      },
    },
    { upsert: true },
  );
  return NextResponse.json({ ok: true });
}

/**
 * Called from the sign-in screen, so there is no session any more. Knowing the
 * token is the proof of ownership: only the phone itself has it.
 */
export async function DELETE(req: Request) {
  if (!(await isSameOrigin(req))) return deny("FORBIDDEN", 403);
  if (!rateLimit(RATE_LIMITS.notificationEvent, `ip:${await getClientIp()}`).ok) return deny("RATE_LIMITED", 429);
  const input = await readToken(req);
  if (!input) return deny("BAD_REQUEST", 400);
  await connectToDatabase();
  await Device.deleteOne({ credentialHash: hash(input.token), transport: "fcm" });
  return NextResponse.json({ ok: true });
}
