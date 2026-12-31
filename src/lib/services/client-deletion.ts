import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { destroyCloudinaryAssets } from "@/lib/media/cloudinary-destroy";
import { escapeRegex } from "@/lib/security/escape-regex";
import { CheckinForm, CheckinResponse } from "@/models/Checkin";
import { ClientIntake } from "@/models/ClientIntake";
import { ClientProgram } from "@/models/ClientProgram";
import { ClientRequest } from "@/models/ClientRequest";
import { Device } from "@/models/Device";
import { ErrorLog } from "@/models/ErrorLog";
import { MealLog } from "@/models/MealLog";
import { Conversation, Message } from "@/models/Message";
import { Notification } from "@/models/Notification";
import { MessageReport } from "@/models/MessageReport";
import { NotificationDelivery } from "@/models/NotificationDelivery";
import { NotificationPreference } from "@/models/NotificationPreference";
import { NutritionImagePlan } from "@/models/NutritionImagePlan";
import { NutritionPlan } from "@/models/NutritionPlan";
import { PasswordResetLog } from "@/models/PasswordResetLog";
import { ProgressEntry } from "@/models/ProgressEntry";
import { HabitLog, Reminder } from "@/models/Reminder";
import { SubscriptionFreezeHistory } from "@/models/SubscriptionFreezeHistory";
import { User } from "@/models/User";
import { WorkoutLog } from "@/models/WorkoutLog";
import { WorkoutReport } from "@/models/WorkoutReport";

/**
 * Uploaded files that belong to this client only. The browser supplies the
 * public ids stored on messages and photos, so an id is trusted only inside
 * the folder its author can upload to: otherwise a client could store someone
 * else's id and have that file destroyed with their own account.
 */
async function clientAssetIds(cid: Types.ObjectId, conversationIds: Types.ObjectId[]): Promise<string[]> {
  const [entries, messages, imagePlans] = await Promise.all([
    ProgressEntry.find({ client: cid }).select("photos").lean(),
    Message.find({ conversation: { $in: conversationIds } }).select("attachments senderRole").lean(),
    NutritionImagePlan.find({ client: cid }).select("images").lean(),
  ]);
  const own = [
    ...entries.flatMap((e) => [e.photos?.front, e.photos?.side, e.photos?.back]),
    ...messages.filter((m) => m.senderRole === "client").flatMap((m) => m.attachments ?? []),
  ].map((a) => a?.publicId);
  const fromCoach = [
    ...messages.filter((m) => m.senderRole === "coach").flatMap((m) => m.attachments ?? []),
    ...imagePlans.flatMap((p) => p.images ?? []),
  ].map((a) => a?.publicId);
  return [
    ...own.filter((id): id is string => !!id && id.startsWith(`hercules/clients/${cid}/`)),
    ...fromCoach.filter((id): id is string => !!id && id.startsWith("hercules/coach/")),
  ];
}

/**
 * Permanently deletes a client account with every record and file tied to it.
 * This is what the privacy policy (/privacy) promises: a new collection that
 * stores client data must be added here too.
 *
 * Performs NO authorization — callers verify ownership or the password first.
 * The account itself goes last, so a failure half-way can simply be retried.
 */
export async function purgeClient(clientId: string): Promise<void> {
  await connectToDatabase();
  const cid = new Types.ObjectId(clientId);
  const account = await User.findById(cid).select("name createdAt clientProfile.coach").lean();
  const name = account?.name?.trim() ?? "";
  const conversationIds = (await Conversation.find({ client: cid }).select("_id").lean()).map((c) => c._id as Types.ObjectId);
  const assets = await clientAssetIds(cid, conversationIds);

  await Promise.all([
    ClientProgram.deleteMany({ client: cid }),
    NutritionPlan.deleteMany({ client: cid }),
    NutritionImagePlan.deleteMany({ client: cid }),
    WorkoutLog.deleteMany({ client: cid }),
    WorkoutReport.deleteMany({ client: cid }),
    MealLog.deleteMany({ client: cid }),
    ProgressEntry.deleteMany({ client: cid }),
    CheckinResponse.deleteMany({ client: cid }),
    CheckinForm.updateMany({ assignedClients: cid }, { $pull: { assignedClients: cid } }),
    ClientIntake.deleteMany({ client: cid }),
    ClientRequest.deleteMany({ client: cid }),
    Reminder.deleteMany({ client: cid }),
    HabitLog.deleteMany({ client: cid }),
    SubscriptionFreezeHistory.deleteMany({ client: cid }),
    PasswordResetLog.deleteMany({ client: cid }),
    Message.deleteMany({ conversation: { $in: conversationIds } }),
    Conversation.deleteMany({ client: cid }),
    MessageReport.deleteMany({ client: cid }),
    Notification.deleteMany({ $or: [{ recipient: cid }, { "target.entityId": clientId }, { link: { $regex: clientId } }] }),
    // The coach's notifications that only mention the client by name. A
    // namesake's old notifications may go too, which beats keeping the name.
    name.length > 1 && account?.clientProfile?.coach
      ? Notification.deleteMany({
          recipient: account.clientProfile.coach,
          createdAt: { $gte: account.createdAt },
          $or: ["titleAr", "titleEn", "bodyAr", "bodyEn"].map((f) => ({ [f]: { $regex: escapeRegex(name) } })),
        })
      : null,
    NotificationDelivery.deleteMany({ user: cid }),
    NotificationPreference.deleteMany({ user: cid }),
    Device.deleteMany({ user: cid }),
    ErrorLog.deleteMany({ userId: cid }),
  ]);
  await destroyCloudinaryAssets(assets, { route: "client-deletion", action: "purgeClient" });
  await User.deleteOne({ _id: cid, role: "client" });
}
