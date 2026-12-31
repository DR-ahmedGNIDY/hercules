"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { PermissionError } from "@/lib/permissions";
import { runAction, ok, fail, type ActionResult } from "./result";
import * as messages from "@/lib/services/messages";
import type { Attachment } from "@/lib/services/messages";
import * as safety from "@/lib/services/message-safety";
import { getAdminCtx } from "./guards";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";
import { rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";

async function ctx() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "coach" && session.user.role !== "client")) {
    throw new PermissionError("Forbidden", "FORBIDDEN");
  }
  return { userId: session.user.id, role: session.user.role as "coach" | "client" };
}

export async function sendMessageAction(
  conversationId: string,
  payload: { text?: string; attachments?: Attachment[] },
): Promise<ActionResult<{ id: string | null }>> {
  return runAction(async () => {
    const { userId, role } = await ctx();
    if (role === "client") {
      const { getClientAccessState } = await import("@/lib/services/subscription");
      const access = await getClientAccessState(userId);
      if (access.frozen) {
        const message =
          access.frozenReason === "frozen_by_coach"
            ? "تم تجميد اشتراكك مؤقتاً. يرجى التواصل مع المدرب."
            : access.frozenReason === "coach"
              ? "حسابك قيد التجميد حالياً نتيجة تجميد حساب المدرب الخاص بك."
              : "انتهى اشتراكك. يرجى التواصل مع مدربك لتجديده.";
        const code =
          access.frozenReason === "frozen_by_coach"
            ? "SUBSCRIPTION_FROZEN"
            : access.frozenReason === "coach"
              ? "COACH_FROZEN"
              : "CLIENT_EXPIRED";
        return fail(message, code);
      }
    }
    const id = await messages.sendMessage(conversationId, userId, role, payload);
    revalidatePath(role === "coach" ? "/coach/messages" : "/client/messages");
    return ok({ id });
  });
}

export async function markConversationReadAction(conversationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { userId, role } = await ctx();
    await messages.markRead(conversationId, userId, role);
    return ok();
  });
}

export async function setBlockedAction(conversationId: string, blocked: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const { userId, role } = await ctx();
    await safety.setBlocked(conversationId, userId, role, blocked === true);
    revalidatePath(role === "coach" ? "/coach/messages" : "/client/messages");
    return ok();
  });
}

export async function reportConversationAction(
  conversationId: string,
  input: { reason: ReportReason; details?: string },
): Promise<ActionResult> {
  return runAction(async () => {
    const { userId, role } = await ctx();
    if (!REPORT_REASONS.includes(input.reason)) return fail("Invalid reason", "VALIDATION");
    if (!rateLimit(RATE_LIMITS.chatReport, userId).ok) return fail("Too many reports", "RATE_LIMITED");
    await safety.reportConversation(conversationId, userId, role, {
      reason: input.reason,
      details: typeof input.details === "string" ? input.details : undefined,
    });
    return ok();
  });
}

export async function resolveReportAction(reportId: string): Promise<ActionResult> {
  return runAction(async () => {
    await getAdminCtx();
    await safety.resolveReport(reportId);
    revalidatePath("/admin/reports");
    return ok();
  });
}

export async function startConversationAction(clientId: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const session = await auth();
    if (session?.user?.role !== "coach") return fail("Forbidden", "FORBIDDEN");
    const convo = await messages.getOrCreateConversation(session.user.id, clientId);
    return ok({ id: convo._id.toString() });
  });
}
