import { Schema, model, models, type Model, type Types } from "mongoose";

/**
 * A client's answers to the new-client questionnaire (questions live in
 * `src/config/intake-form.ts`). Kept out of the User document because it holds
 * health details that most queries have no reason to load.
 */
export const DRAFT_ERRORS = [
  "NO_INTAKE", "UNDER_18", "PREGNANCY", "RUNNING", "NOT_ENOUGH_FOODS",
  "AI_NOT_CONFIGURED", "AI_RATE_LIMITED", "AI_FAILED", "FAILED",
] as const;
export type DraftErrorCode = (typeof DRAFT_ERRORS)[number];

export interface IClientIntake {
  _id: Types.ObjectId;
  client: Types.ObjectId;
  coach: Types.ObjectId;
  answers: Record<string, string>;
  /** Chapter the client stopped at, so they resume where they left off. */
  step: number;
  /** Unset while the client is still filling it in. */
  submittedAt?: Date | null;
  /** Last run of the AI nutrition plan made from these answers. */
  nutritionDraft?: { status?: "running" | "done" | "failed"; at?: Date; runs?: number; error?: DraftErrorCode | null };
  createdAt: Date;
  updatedAt: Date;
}

const ClientIntakeSchema = new Schema<IClientIntake>(
  {
    client: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    coach: { type: Schema.Types.ObjectId, ref: "User", required: true },
    answers: { type: Schema.Types.Mixed, default: {} },
    step: { type: Number, default: 0, min: 0 },
    submittedAt: { type: Date, default: null },
    nutritionDraft: {
      type: new Schema(
        {
          status: { type: String, enum: ["running", "done", "failed"] },
          at: { type: Date },
          runs: { type: Number, default: 0 },
          error: { type: String, enum: [...DRAFT_ERRORS, null], default: null },
        },
        { _id: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true, minimize: false },
);

export const ClientIntake: Model<IClientIntake> =
  (models.ClientIntake as Model<IClientIntake>) || model<IClientIntake>("ClientIntake", ClientIntakeSchema);
