import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { serialize } from "@/lib/serialize";
import { Conversation, Message } from "@/models/Message";
import { MessageReport } from "@/models/MessageReport";
import { User } from "@/models/User";
import { assertParticipant } from "./messages";
import type { ReportReason } from "@/lib/constants";

type Role = "coach" | "client";

/** Block or unblock the other side. Each side controls only its own block. */
export async function setBlocked(conversationId: string, userId: string, role: Role, blocked: boolean) {
  await connectToDatabase();
  await assertParticipant(conversationId, userId, role);
  const field = role === "coach" ? "blockedByCoach" : "blockedByClient";
  await Conversation.updateOne({ _id: conversationId }, { $set: { [field]: blocked } });
}

/** Save a report with the latest messages and tell the platform admins (never the other side). */
export async function reportConversation(
  conversationId: string,
  userId: string,
  role: Role,
  input: { reason: ReportReason; details?: string },
) {
  await connectToDatabase();
  const convo = await assertParticipant(conversationId, userId, role);
  const recent = await Message.find({ conversation: convo._id }).sort({ createdAt: -1 }).limit(20).lean();
  const report = await MessageReport.create({
    conversation: convo._id,
    coach: convo.coach,
    client: convo.client,
    reporterRole: role,
    reason: input.reason,
    details: input.details?.trim().slice(0, 1000) || undefined,
    messages: recent.reverse().map((m) => ({
      senderRole: m.senderRole,
      text: m.text,
      images: (m.attachments ?? []).map((a) => a.url),
      at: m.createdAt,
    })),
  });

  const admins = await User.find({ role: "super_admin" }).select("_id").lean();
  const { createNotification } = await import("./notifications");
  // The report is already saved, so a failed notification must not fail it.
  await Promise.allSettled(
    admins.map((a) =>
      createNotification({
        recipient: String(a._id),
        type: "system",
        titleAr: "بلاغ جديد عن محادثة",
        titleEn: "New chat report",
        link: "/admin/reports",
      }),
    ),
  );
  return String(report._id);
}

export async function listReports() {
  await connectToDatabase();
  const docs = await MessageReport.find()
    .sort({ resolvedAt: 1, createdAt: -1 })
    .limit(100)
    .populate("coach", "name")
    .populate("client", "name")
    .lean();
  return serialize(docs);
}

export async function resolveReport(reportId: string) {
  await connectToDatabase();
  await MessageReport.updateOne({ _id: new Types.ObjectId(reportId) }, { $set: { resolvedAt: new Date() } });
}
