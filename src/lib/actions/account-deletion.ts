"use server";

import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/lib/auth";
import { comparePassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/db";
import { looksLikePhone } from "@/lib/phone";
import { getClientIp } from "@/lib/security/request-context";
import { peekRateLimit, recordRateLimitHit, resetRateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import { purgeClient } from "@/lib/services/client-deletion";
import { findClientsByPhone } from "@/lib/services/clients";
import { createNotification } from "@/lib/services/notifications";
import { User } from "@/models/User";
import { fail, ok, runAction, type ActionResult } from "./result";

/**
 * Permanently deletes the caller's own client account. Works signed in
 * (password only) and signed out (phone + password), because Google Play
 * requires a deletion path that doesn't need the app. Failed attempts share
 * the login form's limits, so this can't be used to guess passwords.
 */
export async function deleteOwnAccountAction(input: { phone?: string; password: string }): Promise<ActionResult> {
  return runAction(async () => {
    const password = String(input.password ?? "");
    const phone = String(input.phone ?? "").trim();
    if (!password) return fail("Password required", "WRONG_CREDENTIALS");

    const session = await auth();
    if (session?.user && session.user.role !== "client") return fail("Clients only", "NOT_CLIENT");
    if (!session?.user && !looksLikePhone(phone)) return fail("Phone required", "WRONG_CREDENTIALS");

    const ipKey = `ip:${await getClientIp()}`;
    const idKey = `id:${session?.user?.id ?? phone.toLowerCase()}`;
    if (!peekRateLimit(RATE_LIMITS.loginIp, ipKey).ok || !peekRateLimit(RATE_LIMITS.login, idKey).ok) {
      return fail("Too many attempts", "RATE_LIMITED");
    }

    await connectToDatabase();
    const candidates = session?.user
      ? await User.find({ _id: session.user.id, role: "client" })
      : await findClientsByPhone(phone);
    let account = null;
    for (const c of candidates) {
      if (await comparePassword(password, c.passwordHash)) {
        account = c;
        break;
      }
    }
    if (!account) {
      recordRateLimitHit(RATE_LIMITS.loginIp, ipKey);
      recordRateLimitHit(RATE_LIMITS.login, idKey);
      return fail("Wrong phone or password", "WRONG_CREDENTIALS");
    }
    resetRateLimit(RATE_LIMITS.login, idKey);

    const coachId = account.clientProfile?.coach?.toString();
    await purgeClient(account._id.toString());
    if (session?.user) await signOut({ redirect: false });

    // No name on purpose: nothing about the person is kept after deletion.
    if (coachId) {
      await createNotification({
        recipient: coachId,
        type: "system",
        titleAr: "أحد العملاء حذف حسابه",
        titleEn: "A client deleted their account",
        bodyAr: "اتمسحت كل بياناته نهائياً بناءً على طلبه.",
        bodyEn: "All of their data was permanently removed at their request.",
        link: "/coach/clients",
      }).catch(() => {});
    }
    revalidatePath("/coach/clients");
    return ok();
  });
}
