"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PermissionError } from "@/lib/permissions";
import { canAccessBranding } from "@/lib/permissions/team";
import { getPrimaryCoachId } from "@/lib/services/coach-account";
import { destroyCloudinaryAssets } from "@/lib/media/cloudinary-destroy";
import { buildTenantFolder } from "@/lib/media/cloudinary-folder";
import {
  SiteContentError,
  addCoachPhotos,
  deleteTransformation,
  moveCoachPhoto,
  moveTransformation,
  removeCoachPhoto,
  saveTransformation,
  setBanner,
  setTransformationVisibility,
} from "@/lib/services/site-content";
import { getCoachAreaCtxFor, type CoachAreaCtx } from "./guards";
import { runAction, ok, fail, type ActionResult } from "./result";

/**
 * The public site belongs to the primary coach. Their account (and any team
 * member they gave the branding permission) can edit it; nobody else can.
 */
async function getSiteEditorCtx(): Promise<CoachAreaCtx> {
  const ctx = await getCoachAreaCtxFor(canAccessBranding);
  const primary = await getPrimaryCoachId();
  if (primary && primary !== ctx.coachId) {
    throw new PermissionError("التحكم في الموقع متاح لمدرب الموقع فقط.", "NOT_SITE_OWNER");
  }
  return ctx;
}

/** A photo is either a bundled /brand/ image or an upload into this coach's website folder. */
function photoSchema(ctx: CoachAreaCtx) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME ?? "";
  const folder = buildTenantFolder("coach", ctx.coachId, "website");
  return z
    .object({
      url: z.string().trim().max(600),
      publicId: z.string().trim().max(300).optional().default(""),
    })
    .refine(
      (p) =>
        (/^\/brand\/[\w\-/]+\.(webp|jpe?g|png)$/i.test(p.url) && p.publicId === "") ||
        (cloud !== "" && p.url.startsWith(`https://res.cloudinary.com/${cloud}/`) && p.publicId.startsWith(`${folder}/`)),
      "صورة غير صالحة",
    );
}

async function cleanup(publicIds: string[], ctx: CoachAreaCtx, action: string) {
  await destroyCloudinaryAssets(publicIds, { route: "/coach/website", action, coachId: ctx.coachId });
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/coach/website");
}

/** Service "not found"/validation errors become typed results. */
async function guarded<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return runAction(async () => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof SiteContentError) return fail(e.message, e.code);
      throw e;
    }
  });
}

const idSchema = z.string().regex(/^[a-f0-9]{24}$/i, "معرّف غير صالح");
const dirSchema = z.enum(["up", "down"]);

/* ───────── Banner ───────── */

export async function setBannerAction(photo: { url: string; publicId?: string } | null): Promise<ActionResult> {
  return guarded(async () => {
    const ctx = await getSiteEditorCtx();
    let value: { url: string; publicId: string } | null = null;
    if (photo) {
      const parsed = photoSchema(ctx).safeParse(photo);
      if (!parsed.success) return fail("صورة غير صالحة", "VALIDATION");
      value = parsed.data;
    }
    const removed = await setBanner(value);
    await cleanup(removed, ctx, "setBanner");
    refresh();
    return ok();
  });
}

/* ───────── Coach photos ───────── */

export async function addCoachPhotoAction(photo: { url: string; publicId?: string }): Promise<ActionResult> {
  return guarded(async () => {
    const ctx = await getSiteEditorCtx();
    const parsed = photoSchema(ctx).safeParse(photo);
    if (!parsed.success) return fail("صورة غير صالحة", "VALIDATION");
    await addCoachPhotos([parsed.data]);
    refresh();
    return ok();
  });
}

export async function removeCoachPhotoAction(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const ctx = await getSiteEditorCtx();
    const removed = await removeCoachPhoto(idSchema.parse(id));
    await cleanup(removed, ctx, "removeCoachPhoto");
    refresh();
    return ok();
  });
}

export async function moveCoachPhotoAction(id: string, dir: "up" | "down"): Promise<ActionResult> {
  return guarded(async () => {
    await getSiteEditorCtx();
    await moveCoachPhoto(idSchema.parse(id), dirSchema.parse(dir));
    refresh();
    return ok();
  });
}

/* ───────── Transformations ───────── */

const optionalWeight = z
  .union([z.number(), z.null()])
  .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 400), "الوزن لازم يكون بين 1 و 400")
  .default(null);

export interface TransformationFormInput {
  id?: string;
  before: { url: string; publicId?: string }[];
  after: { url: string; publicId?: string }[];
  durationValue: number;
  durationUnit: "weeks" | "months";
  name?: string;
  weightBefore?: number | null;
  weightAfter?: number | null;
  note?: string;
  isVisible?: boolean;
}

export async function saveTransformationAction(input: TransformationFormInput): Promise<ActionResult> {
  return guarded(async () => {
    const ctx = await getSiteEditorCtx();
    const photo = photoSchema(ctx);
    const schema = z.object({
      id: idSchema.optional(),
      before: z.array(photo).min(1, "ضيف صورة قبل واحدة على الأقل").max(2, "أقصى حاجة صورتين قبل"),
      after: z.array(photo).min(1, "ضيف صورة بعد واحدة على الأقل").max(2, "أقصى حاجة صورتين بعد"),
      durationValue: z.number().int("المدة لازم تكون رقم صحيح").min(0).max(520),
      durationUnit: z.enum(["weeks", "months"]),
      name: z.string().trim().max(60).default(""),
      weightBefore: optionalWeight,
      weightAfter: optionalWeight,
      note: z.string().trim().max(200).default(""),
      isVisible: z.boolean().default(true),
    });
    const parsed = schema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "بيانات غير صالحة", "VALIDATION");
    const removed = await saveTransformation(parsed.data);
    await cleanup(removed, ctx, "saveTransformation");
    refresh();
    return ok();
  });
}

export async function deleteTransformationAction(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const ctx = await getSiteEditorCtx();
    const removed = await deleteTransformation(idSchema.parse(id));
    await cleanup(removed, ctx, "deleteTransformation");
    refresh();
    return ok();
  });
}

export async function moveTransformationAction(id: string, dir: "up" | "down"): Promise<ActionResult> {
  return guarded(async () => {
    await getSiteEditorCtx();
    await moveTransformation(idSchema.parse(id), dirSchema.parse(dir));
    refresh();
    return ok();
  });
}

export async function setTransformationVisibilityAction(id: string, isVisible: boolean): Promise<ActionResult> {
  return guarded(async () => {
    await getSiteEditorCtx();
    await setTransformationVisibility(idSchema.parse(id), z.boolean().parse(isVisible));
    refresh();
    return ok();
  });
}
