import { z } from "zod";

/**
 * Public sign-up form: a package plus sign-in details. Everything about the
 * client's body, goal and health is asked by the questionnaire that follows.
 */
export const clientRegisterSchema = z
  .object({
    name: z.string().trim().min(2, "الاسم مطلوب").max(80),
    phone: z
      .string()
      .trim()
      .min(8, "رقم الموبايل مطلوب")
      .max(20)
      .regex(/^\+?[0-9\s\-()]+$/, "رقم موبايل غير صالح"),
    password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").max(72),
    confirmPassword: z.string(),
    packageId: z.string().min(1, "اختار باقة"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirmPassword"],
  });

export type ClientRegisterInput = z.input<typeof clientRegisterSchema>;
export type ClientRegisterData = z.output<typeof clientRegisterSchema>;

/** Coach → create / edit a coaching package. Features are one per line. */
export const packageSchema = z.object({
  nameAr: z.string().trim().min(1, "اسم الباقة مطلوب").max(60),
  nameEn: z.string().trim().max(60).default(""),
  taglineAr: z.string().trim().max(80).default(""),
  taglineEn: z.string().trim().max(80).default(""),
  months: z.coerce.number().int().min(1, "المدة شهر على الأقل").max(36, "المدة 36 شهر بحد أقصى"),
  price: z.coerce.number().min(0, "السعر غير صالح").max(1_000_000),
  originalPrice: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  featuresAr: z.string().max(2000).default(""),
  featuresEn: z.string().max(2000).default(""),
  popular: z.boolean().default(false),
  special: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type PackageFormInput = z.input<typeof packageSchema>;
