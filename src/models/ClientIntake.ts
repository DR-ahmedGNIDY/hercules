import { Schema, model, models, type Model, type Types } from "mongoose";

/**
 * A client's answers to the new-client questionnaire (questions live in
 * `src/config/intake-form.ts`). Kept out of the User document because it holds
 * health details that most queries have no reason to load.
 */
export interface IClientIntake {
  _id: Types.ObjectId;
  client: Types.ObjectId;
  coach: Types.ObjectId;
  answers: Record<string, string>;
  /** Chapter the client stopped at, so they resume where they left off. */
  step: number;
  /** Unset while the client is still filling it in. */
  submittedAt?: Date | null;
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
  },
  { timestamps: true, minimize: false },
);

export const ClientIntake: Model<IClientIntake> =
  (models.ClientIntake as Model<IClientIntake>) || model<IClientIntake>("ClientIntake", ClientIntakeSchema);
