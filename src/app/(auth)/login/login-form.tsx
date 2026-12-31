"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn, getSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/providers/i18n-provider";
import { useInAndroidApp } from "@/lib/pwa/use-in-android-app";
import { InstallAppButton } from "@/components/brand/install-app-button";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { homePathForRole } from "@/lib/permissions";

export function LoginForm() {
  const { t } = useI18n();
  const inApp = useInAndroidApp();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const res = await signIn("credentials", {
      redirect: false,
      identifier: values.identifier,
      password: values.password,
    });

    if (!res || res.error) {
      // `code` is set by the typed CredentialsSignin subclasses in the auth
      // provider, so a lockout or a suspended account no longer looks like a
      // wrong password.
      const code = res?.code;
      setServerError(
        code === "rate_limited"
          ? t.auth.tooManyAttempts
          : code === "account_suspended"
            ? t.auth.accountSuspended
            : t.auth.invalidCredentials,
      );
      return;
    }

    const session = await getSession();
    const role = session?.user?.role;
    router.push(role ? homePathForRole(role) : "/");
    router.refresh();
  }

  return (
    <section className="w-full max-w-sm animate-fade-in">
      <header className="mb-8 space-y-2">
        <h1 className="text-headline">{t.auth.loginTitle}</h1>
        <p className="text-muted-foreground">{t.auth.loginSubtitle}</p>
      </header>
      <div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="identifier">{t.auth.usernameOrEmail}</Label>
            <Input
              id="identifier"
              autoComplete="username"
              dir="ltr"
              {...register("identifier")}
            />
            {errors.identifier && (
              <p className="text-sm text-destructive">
                {errors.identifier.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t.common.password}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {serverError && (
            <div role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.auth.loginButton}
          </Button>
        </form>

        <InstallAppButton className="mt-3 w-full" />

        {/* Sign-up lives on the website: the Android app can't open /register. */}
        {!inApp && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            {t.auth.noAccount}{" "}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              {t.auth.createOne}
            </Link>
          </p>
        )}
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {t.auth.clientLoginNote}
        </p>
      </div>
    </section>
  );
}
