import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { ClientIntake } from "@/models/ClientIntake";
import { INTAKE_CHAPTERS, ageFrom, cleanIntake, type IntakeAnswers } from "@/config/intake-form";
import { createNotification } from "./notifications";
import { logError } from "@/lib/logging/error-log";
import type { ClientGoal, Gender } from "@/lib/constants";

export interface IntakeDTO {
  answers: IntakeAnswers;
  step: number;
  submittedAt: string | null;
}

/** Thrown when the questionnaire was already sent (or never asked for). */
export class IntakeClosedError extends Error {
  code = "INTAKE_CLOSED" as const;
}

function toDTO(d: { answers?: Record<string, string>; step?: number; submittedAt?: Date | null } | null): IntakeDTO | null {
  if (!d) return null;
  return {
    answers: { ...(d.answers ?? {}) },
    step: d.step ?? 0,
    submittedAt: d.submittedAt ? new Date(d.submittedAt).toISOString() : null,
  };
}

/** The client's own questionnaire, draft included. */
export async function getMyIntake(clientId: string): Promise<IntakeDTO | null> {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(clientId)) return null;
  return toDTO(await ClientIntake.findOne({ client: clientId }).lean());
}

/** Submitted questionnaires of a coach's clients, keyed by client id. */
export async function getSubmittedIntakes(coachId: string, clientIds: string[]): Promise<Record<string, IntakeDTO>> {
  await connectToDatabase();
  const ids = clientIds.filter((id) => Types.ObjectId.isValid(id));
  if (ids.length === 0) return {};
  const docs = await ClientIntake.find({
    coach: new Types.ObjectId(coachId),
    client: { $in: ids },
    submittedAt: { $ne: null },
  }).lean();
  return Object.fromEntries(docs.map((d) => [String(d.client), toDTO(d)!]));
}

async function openIntakeCoach(clientId: string): Promise<Types.ObjectId> {
  await connectToDatabase();
  const client = await User.findOne({ _id: clientId, role: "client", "clientProfile.intakeStatus": "pending" })
    .select("clientProfile.coach")
    .lean();
  if (!client?.clientProfile?.coach) throw new IntakeClosedError("INTAKE_CLOSED");
  return client.clientProfile.coach;
}

const clampStep = (n: number) => Math.min(Math.max(Math.trunc(n) || 0, 0), INTAKE_CHAPTERS.length - 1);

export async function saveIntakeDraft(clientId: string, raw: Record<string, unknown>, step: number): Promise<void> {
  const coach = await openIntakeCoach(clientId);
  await ClientIntake.updateOne(
    // A late draft must never overwrite the answers already sent.
    { client: clientId, submittedAt: null },
    { $set: { coach, answers: cleanIntake(raw).answers, step: clampStep(step) } },
    { upsert: true },
  );
}

/**
 * Sends the questionnaire: stores the answers, copies the basics (age, weight,
 * height, goal...) onto the client's profile and tells the coach.
 * Returns the ids of required questions still unanswered, or [] when sent.
 */
export async function submitIntake(clientId: string, raw: Record<string, unknown>): Promise<string[]> {
  const coach = await openIntakeCoach(clientId);
  const { answers, missing } = cleanIntake(raw);
  if (missing.length > 0) return missing;

  await ClientIntake.updateOne(
    { client: clientId },
    { $set: { coach, answers, step: INTAKE_CHAPTERS.length - 1, submittedAt: new Date() } },
    { upsert: true },
  );

  const weight = Number(answers.weight);
  // The status filter makes a double submit send one notification only.
  const before = await User.findOneAndUpdate(
    { _id: clientId, "clientProfile.intakeStatus": "pending" },
    {
      $set: {
        "clientProfile.intakeStatus": "done",
        "clientProfile.age": ageFrom(answers.birthDate)!,
        "clientProfile.gender": answers.gender as Gender,
        "clientProfile.height": Number(answers.height),
        "clientProfile.startWeight": weight,
        "clientProfile.currentWeight": weight,
        "clientProfile.goal": answers.mainGoal as ClientGoal,
      },
    },
  )
    .select("name clientProfile.signupStatus")
    .lean();

  if (before) {
    try {
      await createNotification({
        recipient: String(coach),
        type: "new_client",
        titleAr: `${before.name} كمّل استمارة البيانات`,
        titleEn: `${before.name} completed the questionnaire`,
        link: before.clientProfile?.signupStatus === "pending" ? "/coach/requests" : `/coach/clients/${clientId}`,
      });
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      await logError(
        { type: "SERVER_ERROR", message: `Intake notification failed: ${error.message}`, stack: error.stack, route: "/client", action: "submitIntake" },
        e,
      ).catch(() => {});
    }
  }
  return [];
}
