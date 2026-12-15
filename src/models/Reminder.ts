import { Schema, model, models, type Model, type Types } from "mongoose";

export const REMINDER_KINDS = ["water", "supplement"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/**
 * A recurring health reminder for one client — drink water or take a
 * vitamin/supplement. Set by the client's coach or by the client.
 * All times are "HH:MM" wall-clock in Africa/Cairo.
 */
export interface IReminder {
  _id: Types.ObjectId;
  client: Types.ObjectId;
  coach: Types.ObjectId;
  createdBy: "coach" | "client";
  kind: ReminderKind;
  title: string;
  dose?: string;
  /** Supplements: exact times of day. */
  times: string[];
  /** Water: remind every N minutes between start and end, toward a daily goal. */
  water?: { goalMl: number; cupMl: number; start: string; end: string; everyMinutes: number };
  /** 0=Sun … 6=Sat. Empty = every day. */
  days: number[];
  active: boolean;
  /** Slot key ("YYYY-MM-DD HH:MM") of the last reminder sent — prevents duplicates. */
  lastSentKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderSchema = new Schema<IReminder>(
  {
    client: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    coach: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    createdBy: { type: String, enum: ["coach", "client"], required: true },
    kind: { type: String, enum: REMINDER_KINDS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    dose: { type: String, trim: true, maxlength: 80 },
    times: { type: [String], default: [] },
    water: {
      type: new Schema(
        {
          goalMl: { type: Number, min: 250, max: 10000 },
          cupMl: { type: Number, min: 50, max: 2000 },
          start: { type: String },
          end: { type: String },
          everyMinutes: { type: Number, min: 30, max: 480 },
        },
        { _id: false },
      ),
    },
    days: { type: [Number], default: [] },
    active: { type: Boolean, default: true, index: true },
    lastSentKey: { type: String },
  },
  { timestamps: true },
);

export const Reminder: Model<IReminder> =
  (models.Reminder as Model<IReminder>) || model<IReminder>("Reminder", ReminderSchema);

/**
 * One client's water + supplement tracking for one Cairo day.
 * `taken` holds "<reminderId>@HH:MM" keys of supplement doses marked done.
 */
export interface IHabitLog {
  _id: Types.ObjectId;
  client: Types.ObjectId;
  day: string; // YYYY-MM-DD (Africa/Cairo)
  waterMl: number;
  taken: string[];
  createdAt: Date;
  updatedAt: Date;
}

const HabitLogSchema = new Schema<IHabitLog>(
  {
    client: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true },
    waterMl: { type: Number, default: 0, min: 0 },
    taken: { type: [String], default: [] },
  },
  { timestamps: true },
);
HabitLogSchema.index({ client: 1, day: 1 }, { unique: true });

export const HabitLog: Model<IHabitLog> =
  (models.HabitLog as Model<IHabitLog>) || model<IHabitLog>("HabitLog", HabitLogSchema);
