"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/components/providers/i18n-provider";
import { clientRegisterSchema, type ClientRegisterData } from "@/lib/validations/client-signup";
import { registerClient } from "@/lib/actions/auth";
import { ARAB_COUNTRIES } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";
import type { PackageDTO } from "@/lib/services/coaching-packages";

/**
 * Sign-up in three steps: plan → sign-in details → questionnaire. The account
 * is created at the end of step two, and the client area then opens straight
 * on the questionnaire (step three), so a half-filled one is never lost.
 */
export function RegisterForm({
  packages,
  preselectedPackageId,
}: {
  packages: PackageDTO[];
  preselectedPackageId?: string;
}) {
  const { t, locale, dir } = useI18n();
  const L = (ar: string, en: string) => (locale === "ar" ? ar : en);
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const [country, setCountry] = useState<string>(ARAB_COUNTRIES[0].value);
  const [nationalPhone, setNationalPhone] = useState("");
  /** Signed in and on the way to the questionnaire. */
  const [leaving, setLeaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const top = useRef<HTMLElement>(null);
  const dialCode = ARAB_COUNTRIES.find((c) => c.value === country)?.dialCode ?? "+20";
  const Next = dir === "rtl" ? ArrowLeft : ArrowRight;

  const initialPackage =
    packages.find((p) => p.id === preselectedPackageId)?.id ??
    packages.find((p) => p.popular)?.id ??
    packages[0]?.id ??
    "";

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ClientRegisterData>({
    resolver: zodResolver(clientRegisterSchema),
    defaultValues: { name: "", phone: "", password: "", confirmPassword: "", packageId: initialPackage },
  });

  const busy = isSubmitting || leaving;
  const packageId = watch("packageId");
  const selected = packages.find((p) => p.id === packageId);
  // Drop a leading 0 from the local number so +20 010… becomes +2010….
  const localDigits = nationalPhone.replace(/^0+/, "");

  useEffect(() => {
    setValue("phone", localDigits ? `${dialCode}${localDigits}` : "", { shouldValidate: false });
  }, [dialCode, localDigits, setValue]);

  function goTo(s: 1 | 2) {
    setServerError(null);
    setStep(s);
    top.current?.scrollIntoView({ block: "start" });
  }

  async function trySignIn(values: ClientRegisterData): Promise<boolean> {
    try {
      const r = await signIn("credentials", {
        redirect: false,
        identifier: values.phone,
        password: values.password,
      });
      if (!r || r.error) return false;
      setLeaving(true);
      router.push("/client");
      router.refresh();
      return true;
    } catch {
      return false;
    }
  }

  async function onSubmit(values: ClientRegisterData) {
    setServerError(null);
    // This number is the login, so a missing digit would lock the client out.
    if (country === "EG" && !/^1[0125]\d{8}$/.test(localDigits)) {
      setError("phone", { type: "format" }, { shouldFocus: false });
      return;
    }
    let res: Awaited<ReturnType<typeof registerClient>>;
    try {
      res = await registerClient(values);
    } catch {
      // Network drop / server action failure: the account may or may not exist.
      // Try signing in first so a client who WAS created isn't asked to retry.
      if (await trySignIn(values)) return;
      setServerError(t.common.errorDescription);
      return;
    }

    if (!res.ok) {
      // A previous attempt may have created the account even though it showed
      // an error. If these exact credentials work, just sign them in.
      if (res.error === "PHONE_TAKEN" && (await trySignIn(values))) return;
      if (res.error === "PHONE_TAKEN") {
        setError("phone", { type: "taken" });
      } else if (res.error === "RATE_LIMITED") {
        setServerError(
          L("محاولات تسجيل كتير من نفس الجهاز. جرّب تاني بعد ساعة.", "Too many sign-ups from this device. Please try again in an hour."),
        );
      } else if (res.error === "PACKAGE_UNAVAILABLE") {
        goTo(1);
        setServerError(L("الباقة دي مبقتش متاحة. اختار باقة تانية.", "That plan is no longer available. Pick another one."));
        router.refresh();
      } else if (res.error === "SIGNUP_CLOSED" || res.error === "VALIDATION") {
        setServerError(res.message ?? t.common.errorDescription);
      } else {
        setServerError(t.common.errorDescription);
      }
      return;
    }

    // Sign in straight away; the client area opens on the questionnaire.
    if (!(await trySignIn(values))) router.push("/login");
  }

  const messages: Partial<Record<keyof ClientRegisterData, string>> = {
    name: L("اكتب اسمك بالكامل", "Enter your full name"),
    phone:
      errors.phone?.type === "taken"
        ? L("الرقم ده مسجل بالفعل. سجّل دخولك بيه.", "This number already has an account. Sign in with it.")
        : L("رقم الموبايل مش مظبوط. راجع الأرقام.", "That mobile number doesn't look right. Check the digits."),
    password: L("كلمة المرور ٨ حروف أو أرقام على الأقل", "Use at least 8 characters"),
    confirmPassword: L("كلمتين المرور مش زي بعض", "The passwords don't match"),
  };
  const err = (key: keyof typeof messages) =>
    errors[key] ? <p role="alert" className="text-sm text-destructive">{messages[key]}</p> : null;

  const steps = [L("الباقة", "Plan"), L("بيانات الدخول", "Sign-in"), L("الاستمارة", "Questionnaire")];

  return (
    <section ref={top} className="w-full max-w-xl scroll-mt-6 animate-fade-in">
      <ol className="mb-8 flex items-start" aria-label={L("خطوات التسجيل", "Sign-up steps")}>
        {steps.map((label, i) => {
          const n = i + 1;
          const isDone = n < step;
          const active = n === step;
          return (
            <li key={label} aria-current={active ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-2 text-center">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn("absolute end-1/2 top-[17px] h-0.5 w-full transition-colors duration-500", n <= step ? "bg-primary" : "bg-border")}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors duration-300",
                  active || isDone ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  active && "ring-4 ring-primary/20",
                )}
              >
                {isDone ? <Check className="h-4 w-4" strokeWidth={3} /> : formatNumber(n, locale)}
              </span>
              <span className={cn("text-xs font-semibold", active ? "text-foreground" : "text-muted-foreground")}>{label}</span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <input type="hidden" {...register("packageId")} />
        <input type="hidden" {...register("phone")} />

        {step === 1 ? (
          <div key="plan" className="animate-fade-in">
            <h1 className="text-headline">{L("اختار باقتك", "Choose your plan")}</h1>
            <p className="mt-2 text-muted-foreground">
              {L("الدفع بعد التسجيل، بإنستاباي أو فودافون كاش.", "You pay after signing up, by InstaPay or Vodafone Cash.")}
            </p>

            <div role="radiogroup" aria-label={L("الباقات", "Plans")} className="mt-6 space-y-3">
              {packages.map((p) => {
                const active = p.id === packageId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setValue("packageId", p.id)}
                    className={cn(
                      "press w-full rounded-3xl border-2 bg-card p-4 text-start shadow-soft transition-colors sm:p-5",
                      active ? "border-primary" : "border-transparent hover:border-border",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          active ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
                        )}
                      >
                        {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold">{p.name[locale] || p.name.ar}</span>
                          {p.popular && (
                            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                              {L("الأكثر اختياراً", "Most chosen")}
                            </span>
                          )}
                        </span>
                        {(p.tagline[locale] || p.tagline.ar) && (
                          <span className="block text-sm text-muted-foreground">{p.tagline[locale] || p.tagline.ar}</span>
                        )}
                      </span>
                      <span className="shrink-0 text-end">
                        {p.originalPrice && (
                          <span className="block text-xs text-muted-foreground line-through">{formatNumber(p.originalPrice, locale)}</span>
                        )}
                        <span className="block text-xl font-extrabold tabular-nums">
                          {formatNumber(p.price, locale)}{" "}
                          <span className="text-xs font-medium text-muted-foreground">{L("ج.م", "EGP")}</span>
                        </span>
                      </span>
                    </span>
                    {active && p.features.length > 0 && (
                      <span className="mt-4 block space-y-1.5 border-t border-border/70 pt-4 text-sm">
                        {p.features.map((f, i) => (
                          <span key={i} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span>{f[locale] || f.ar}</span>
                          </span>
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <ServerError>{serverError}</ServerError>
            <Button type="button" size="lg" className="mt-6 w-full" disabled={!selected} onClick={() => goTo(2)}>
              {L("كمّل", "Continue")}
              <Next className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div key="account" className="animate-fade-in">
            <h1 className="text-headline">{L("بيانات الدخول", "Your sign-in details")}</h1>

            {selected && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-muted/70 px-4 py-3 text-sm">
                <span>
                  <b>{selected.name[locale] || selected.name.ar}</b>
                  <span className="text-muted-foreground"> — {formatNumber(selected.price, locale)} {L("ج.م", "EGP")}</span>
                </span>
                <button type="button" onClick={() => goTo(1)} disabled={busy} className="font-semibold text-primary hover:underline">
                  {L("غيّر الباقة", "Change plan")}
                </button>
              </div>
            )}

            <div className="mt-6 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">{t.auth.fullName}</Label>
                <Input id="name" autoComplete="name" className="h-12" {...register("name")} />
                {err("name")}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone-input">{L("رقم الموبايل (واتساب)", "Mobile number (WhatsApp)")}</Label>
                <div className="flex gap-2" dir="ltr">
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="h-12 w-28 shrink-0" aria-label={L("الدولة", "Country")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ARAB_COUNTRIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.flag} {c.dialCode}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    id="phone-input"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="01012345678"
                    aria-invalid={!!errors.phone}
                    aria-describedby="phone-note"
                    value={nationalPhone}
                    onChange={(e) =>
                      setNationalPhone(
                        e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^0-9]/g, ""),
                      )
                    }
                    className="h-12 flex-1 text-lg tracking-wide md:text-lg"
                  />
                </div>
                {err("phone")}
                <div id="phone-note" className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
                  <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p className="leading-relaxed">
                    <b>{L("ده الرقم اللي هتسجّل بيه الدخول", "This number is how you sign in")}</b>
                    {nationalPhone && <> <bdi dir="ltr" className="font-bold tabular-nums">{nationalPhone}</bdi></>}
                    <br />
                    {L("مع كلمة المرور اللي تحت. اكتب رقم بتستخدمه.", "with the password below. Use a number you keep.")}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">{t.common.password}</Label>
                <div className="relative" dir="ltr">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="h-12 pe-12"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? L("اخفي كلمة المرور", "Hide password") : L("اظهر كلمة المرور", "Show password")}
                    className="absolute inset-y-0 end-0 flex w-12 items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {err("password")}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t.auth.confirmPassword}</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  autoComplete="new-password"
                  className="h-12"
                  {...register("confirmPassword")}
                />
                {err("confirmPassword")}
              </div>
            </div>

            <ServerError>{serverError}</ServerError>
            <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {L("اعمل الحساب وكمّل للاستمارة", "Create account and continue")}
              {!busy && <Next className="h-4 w-4" />}
            </Button>
            <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
              {L("بإنشاء الحساب إنت موافق على ", "By creating an account you agree to the ")}
              <Link href="/terms" target="_blank" className="text-primary underline underline-offset-4">
                {L("شروط الاستخدام", "terms of use")}
              </Link>
              {L("، وإننا نستخدم بياناتك، ومنها بياناتك الصحية، حسب ", " and to our use of your data, including health data, as described in the ")}
              <Link href="/privacy" target="_blank" className="text-primary underline underline-offset-4">
                {L("سياسة الخصوصية", "privacy policy")}
              </Link>
              .
            </p>
          </div>
        )}
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </section>
  );
}

function ServerError({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <div role="alert" className="mt-5 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {children}
    </div>
  );
}
