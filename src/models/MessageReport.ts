import { Schema, model, models, type Model, type Types } from "mongoose";
import { REPORT_REASONS, type ReportReason } from "@/lib/constants";

/** A chat report from a client or a coach, reviewed by the platform admin. */
export interface IMessageReport {
  _id: Types.ObjectId;
  conversation: Types.ObjectId;
  coach: Types.ObjectId;
  client: Types.ObjectId;
  reporterRole: "coach" | "client";
  reason: ReportReason;
  details?: string;
  /** The latest messages when the report was made, so it can be judged later. */
  messages: { senderRole: "coach" | "client"; text?: string; images: string[]; at: Date }[];
  resolvedAt?: Date | null;
  createdAt: Date;
}

const MessageReportSchema = new Schema<IMessageReport>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    coach: { type: Schema.Types.ObjectId, ref: "User", required: true },
    client: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    reporterRole: { type: String, enum: ["coach", "client"], required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, maxlength: 1000 },
    messages: [
      {
        _id: false,
        senderRole: { type: String, enum: ["coach", "client"], required: true },
        text: { type: String },
        images: { type: [String], default: [] },
        at: { type: Date, required: true },
      },
    ],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

MessageReportSchema.index({ resolvedAt: 1, createdAt: -1 });

export const MessageReport: Model<IMessageReport> =
  (models.MessageReport as Model<IMessageReport>) || model<IMessageReport>("MessageReport", MessageReportSchema);
