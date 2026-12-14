import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { SiteContent, type IPricingText, type ISitePhoto, type ITransformation } from "@/models/SiteContent";
import { BRAND } from "@/config/brand";
import { DEFAULT_TRANSFORMATIONS, GALLERY } from "@/config/site-content";

/* ───────────────────────── DTOs ───────────────────────── */

export interface SitePhotoDTO {
  id: string;
  url: string;
  /** Cloudinary public id ("" for bundled images). */
  publicId: string;
}

export interface TransformationDTO {
  id: string;
  before: SitePhotoDTO[];
  after: SitePhotoDTO[];
  durationValue: number;
  durationUnit: "weeks" | "months";
  name: string;
  weightBefore: number | null;
  weightAfter: number | null;
  note: string;
  isVisible: boolean;
}

export interface SiteContentDTO {
  /** Custom banner, or null when the bundled default is in use. */
  banner: SitePhotoDTO | null;
  coachPhotos: SitePhotoDTO[];
  transformations: TransformationDTO[];
}

type Localized = { ar: string; en: string };

/** Copy of the site's "Plans" section. Empty strings mean "use the built-in text". */
export interface PricingTextDTO {
  visible: boolean;
  title: Localized;
  highlight: Localized;
  subtitle: Localized;
}

export const EMPTY_PRICING_TEXT: PricingTextDTO = {
  visible: true,
  title: { ar: "", en: "" },
  highlight: { ar: "", en: "" },
  subtitle: { ar: "", en: "" },
};

/** What the public landing page needs, already resolved to URLs. */
export interface PublicSiteContent {
  banner: string;
  coachPhotos: string[];
  transformations: TransformationDTO[];
  pricing: PricingTextDTO;
}

export class SiteContentError extends Error {
  constructor(
    public code: "NOT_FOUND" | "VALIDATION",
    message: string,
  ) {
    super(message);
  }
}

/* ───────────────────────── Defaults ───────────────────────── */

const tPhoto = (n: number) => `/brand/transformations/t-${n}.webp`;

function defaultTransformations(): Omit<ITransformation, "_id">[] {
  return DEFAULT_TRANSFORMATIONS.map((t) => ({
    before: t.before.map((n) => ({ url: tPhoto(n), publicId: "" }) as ISitePhoto),
    after: t.after.map((n) => ({ url: tPhoto(n), publicId: "" }) as ISitePhoto),
    durationValue: t.durationValue,
    durationUnit: t.durationUnit,
    name: "",
    weightBefore: null,
    weightAfter: null,
    note: "",
    isVisible: true,
  }));
}

/** Static content used when the database is empty or unreachable. */
export function fallbackPublicContent(): PublicSiteContent {
  return {
    banner: BRAND.images.portrait,
    coachPhotos: [...GALLERY.coach],
    pricing: EMPTY_PRICING_TEXT,
    transformations: defaultTransformations().map((t, i) => ({
      id: `default-${i}`,
      before: t.before.map((p, j) => ({ id: `b${i}-${j}`, url: p.url, publicId: "" })),
      after: t.after.map((p, j) => ({ id: `a${i}-${j}`, url: p.url, publicId: "" })),
      durationValue: t.durationValue,
      durationUnit: t.durationUnit,
      name: "",
      weightBefore: null,
      weightAfter: null,
      note: "",
      isVisible: true,
    })),
  };
}

/* ───────────────────────── Mapping ───────────────────────── */

const photoDTO = (p: ISitePhoto): SitePhotoDTO => ({ id: String(p._id), url: p.url, publicId: p.publicId ?? "" });

function transformationDTO(t: ITransformation): TransformationDTO {
  return {
    id: String(t._id),
    before: (t.before ?? []).map(photoDTO),
    after: (t.after ?? []).map(photoDTO),
    durationValue: t.durationValue ?? 0,
    durationUnit: t.durationUnit ?? "months",
    name: t.name ?? "",
    weightBefore: t.weightBefore ?? null,
    weightAfter: t.weightAfter ?? null,
    note: t.note ?? "",
    isVisible: t.isVisible !== false,
  };
}

const loc = (v?: Partial<Localized> | null): Localized => ({ ar: v?.ar ?? "", en: v?.en ?? "" });

function pricingDTO(p?: IPricingText | null): PricingTextDTO {
  return {
    visible: p?.visible !== false,
    title: loc(p?.title),
    highlight: loc(p?.highlight),
    subtitle: loc(p?.subtitle),
  };
}

/* ───────────────────────── Reads ───────────────────────── */

/** Loads the document, importing the bundled default photos the first time. */
async function loadDoc() {
  await connectToDatabase();
  let doc = await SiteContent.findOne({ key: "global" });
  if (!doc) {
    doc = await SiteContent.findOneAndUpdate(
      { key: "global" },
      { $setOnInsert: { key: "global", seeded: false, coachPhotos: [], transformations: [] } },
      { upsert: true, new: true },
    );
  }
  if (!doc!.seeded) {
    doc!.coachPhotos = GALLERY.coach.map((url) => ({ url, publicId: "" })) as never;
    doc!.transformations = defaultTransformations() as never;
    doc!.seeded = true;
    await doc!.save();
  }
  return doc!;
}

export async function getSiteContent(): Promise<SiteContentDTO> {
  const doc = await loadDoc();
  return {
    banner: doc.banner?.url ? photoDTO(doc.banner) : null,
    coachPhotos: doc.coachPhotos.map(photoDTO),
    transformations: doc.transformations.map((t) => transformationDTO(t)),
  };
}

/** Public page content. Never throws: falls back to the bundled photos. */
export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  try {
    const c = await getSiteContent();
    return {
      banner: c.banner?.url || BRAND.images.portrait,
      coachPhotos: c.coachPhotos.map((p) => p.url),
      transformations: c.transformations.filter((t) => t.isVisible && t.before.length > 0 && t.after.length > 0),
      pricing: await getPricingText(),
    };
  } catch {
    return fallbackPublicContent();
  }
}

export async function getPricingText(): Promise<PricingTextDTO> {
  const doc = await loadDoc();
  return pricingDTO(doc.pricing);
}

/* ───────────────────────── Writes ───────────────────────── */

export async function setPricingText(input: PricingTextDTO): Promise<void> {
  const doc = await loadDoc();
  doc.pricing = pricingDTO(input) as never;
  await doc.save();
}

/* Each write returns the public ids of Cloudinary files that are no longer used. */

const isId = (id: string) => Types.ObjectId.isValid(id);

export async function setBanner(photo: { url: string; publicId?: string } | null): Promise<string[]> {
  const doc = await loadDoc();
  const removed = doc.banner?.publicId ? [doc.banner.publicId] : [];
  doc.banner = (photo ? { url: photo.url, publicId: photo.publicId ?? "" } : null) as never;
  await doc.save();
  return removed;
}

export async function addCoachPhotos(photos: { url: string; publicId?: string }[]): Promise<void> {
  const doc = await loadDoc();
  for (const p of photos) doc.coachPhotos.push({ url: p.url, publicId: p.publicId ?? "" } as never);
  await doc.save();
}

export async function removeCoachPhoto(id: string): Promise<string[]> {
  if (!isId(id)) throw new SiteContentError("NOT_FOUND", "الصورة غير موجودة");
  const doc = await loadDoc();
  const photo = doc.coachPhotos.find((p) => String(p._id) === id);
  if (!photo) throw new SiteContentError("NOT_FOUND", "الصورة غير موجودة");
  doc.coachPhotos = doc.coachPhotos.filter((p) => String(p._id) !== id) as never;
  await doc.save();
  return photo.publicId ? [photo.publicId] : [];
}

function move<T extends { _id: Types.ObjectId }>(list: T[], id: string, dir: "up" | "down"): T[] {
  const i = list.findIndex((x) => String(x._id) === id);
  if (i < 0) throw new SiteContentError("NOT_FOUND", "العنصر غير موجود");
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export async function moveCoachPhoto(id: string, dir: "up" | "down"): Promise<void> {
  const doc = await loadDoc();
  doc.coachPhotos = move(doc.coachPhotos, id, dir) as never;
  await doc.save();
}

export interface TransformationInput {
  id?: string;
  before: { url: string; publicId?: string }[];
  after: { url: string; publicId?: string }[];
  durationValue: number;
  durationUnit: "weeks" | "months";
  name: string;
  weightBefore: number | null;
  weightAfter: number | null;
  note: string;
  isVisible: boolean;
}

export async function saveTransformation(input: TransformationInput): Promise<string[]> {
  const doc = await loadDoc();
  const data = {
    before: input.before.map((p) => ({ url: p.url, publicId: p.publicId ?? "" })),
    after: input.after.map((p) => ({ url: p.url, publicId: p.publicId ?? "" })),
    durationValue: input.durationValue,
    durationUnit: input.durationUnit,
    name: input.name,
    weightBefore: input.weightBefore,
    weightAfter: input.weightAfter,
    note: input.note,
    isVisible: input.isVisible,
  };

  if (!input.id) {
    doc.transformations.push(data as never);
    await doc.save();
    return [];
  }

  if (!isId(input.id)) throw new SiteContentError("NOT_FOUND", "التحوّل غير موجود");
  const t = doc.transformations.find((x) => String(x._id) === input.id);
  if (!t) throw new SiteContentError("NOT_FOUND", "التحوّل غير موجود");
  const kept = new Set([...data.before, ...data.after].map((p) => p.publicId).filter(Boolean));
  const removed = [...t.before, ...t.after].map((p) => p.publicId).filter((pid): pid is string => !!pid && !kept.has(pid));
  Object.assign(t, data);
  await doc.save();
  return removed;
}

export async function deleteTransformation(id: string): Promise<string[]> {
  if (!isId(id)) throw new SiteContentError("NOT_FOUND", "التحوّل غير موجود");
  const doc = await loadDoc();
  const t = doc.transformations.find((x) => String(x._id) === id);
  if (!t) throw new SiteContentError("NOT_FOUND", "التحوّل غير موجود");
  doc.transformations = doc.transformations.filter((x) => String(x._id) !== id) as never;
  await doc.save();
  return [...t.before, ...t.after].map((p) => p.publicId).filter((pid): pid is string => !!pid);
}

export async function moveTransformation(id: string, dir: "up" | "down"): Promise<void> {
  const doc = await loadDoc();
  doc.transformations = move(doc.transformations, id, dir) as never;
  await doc.save();
}

export async function setTransformationVisibility(id: string, isVisible: boolean): Promise<void> {
  const doc = await loadDoc();
  const t = doc.transformations.find((x) => String(x._id) === id);
  if (!t) throw new SiteContentError("NOT_FOUND", "التحوّل غير موجود");
  t.isVisible = isVisible;
  await doc.save();
}
