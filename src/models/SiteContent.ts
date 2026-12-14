import { Schema, model, models, type Model, type Types } from "mongoose";

/**
 * Public-website content the coach edits from "التحكم في الويب سايت":
 * the hero banner, the coach photo gallery and client transformations.
 * A single document (key "global"). Image URLs are either Cloudinary uploads
 * or the bundled defaults under /brand/.
 */
export interface ISitePhoto {
  _id: Types.ObjectId;
  url: string;
  /** Cloudinary public id, for cleanup on delete. Empty for bundled images. */
  publicId?: string;
}

export interface ITransformation {
  _id: Types.ObjectId;
  /** 1–2 photos each. */
  before: ISitePhoto[];
  after: ISitePhoto[];
  /** Training duration, e.g. 3 + "months". 0 hides the badge. */
  durationValue: number;
  durationUnit: "weeks" | "months";
  /** Optional details. */
  name?: string;
  weightBefore?: number | null;
  weightAfter?: number | null;
  note?: string;
  isVisible: boolean;
}

export interface ILocalized {
  ar: string;
  en: string;
}

/** Headline copy of the site's "Plans" section. Empty strings use the built-in text. */
export interface IPricingText {
  visible: boolean;
  title: ILocalized;
  highlight: ILocalized;
  subtitle: ILocalized;
}

export interface ISiteContent {
  _id: Types.ObjectId;
  key: "global";
  banner?: ISitePhoto | null;
  coachPhotos: ISitePhoto[];
  transformations: ITransformation[];
  pricing?: IPricingText;
  /** True once the bundled default photos have been imported. */
  seeded: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PhotoSchema = new Schema<ISitePhoto>(
  {
    url: { type: String, required: true, trim: true, maxlength: 600 },
    publicId: { type: String, default: "", maxlength: 300 },
  },
  { _id: true },
);

const TransformationSchema = new Schema<ITransformation>(
  {
    before: { type: [PhotoSchema], default: [] },
    after: { type: [PhotoSchema], default: [] },
    durationValue: { type: Number, default: 0, min: 0, max: 520 },
    durationUnit: { type: String, enum: ["weeks", "months"], default: "months" },
    name: { type: String, default: "", trim: true, maxlength: 60 },
    weightBefore: { type: Number, default: null, min: 0, max: 400 },
    weightAfter: { type: Number, default: null, min: 0, max: 400 },
    note: { type: String, default: "", trim: true, maxlength: 200 },
    isVisible: { type: Boolean, default: true },
  },
  { _id: true },
);

const LocalizedSchema = new Schema<ILocalized>(
  { ar: { type: String, default: "", trim: true, maxlength: 160 }, en: { type: String, default: "", trim: true, maxlength: 160 } },
  { _id: false },
);

const PricingTextSchema = new Schema<IPricingText>(
  {
    visible: { type: Boolean, default: true },
    title: { type: LocalizedSchema, default: () => ({}) },
    highlight: { type: LocalizedSchema, default: () => ({}) },
    subtitle: { type: LocalizedSchema, default: () => ({}) },
  },
  { _id: false },
);

const SiteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, default: "global", unique: true },
    banner: { type: PhotoSchema, default: null },
    coachPhotos: { type: [PhotoSchema], default: [] },
    transformations: { type: [TransformationSchema], default: [] },
    pricing: { type: PricingTextSchema, default: () => ({}) },
    seeded: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SiteContent: Model<ISiteContent> =
  (models.SiteContent as Model<ISiteContent>) || model<ISiteContent>("SiteContent", SiteContentSchema);

export default SiteContent;
