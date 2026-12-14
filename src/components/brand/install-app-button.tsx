"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { usePwaInstall } from "@/lib/pwa/use-pwa-install";

/**
 * "Install the app" button for the login screen.
 * Android/desktop Chrome: shows the native install prompt; if the browser has none
 * (or it's dismissed) it opens /install with manual steps. iPhone: opens /install,
 * which explains Safari's "Add to Home Screen". Hidden when already running as the app.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const { locale } = useI18n();
  const router = useRouter();
  const { platform, runningAsApp, installed, install } = usePwaInstall();

  if (platform === null || runningAsApp || installed) return null;

  const label = locale === "ar" ? "تثبيت التطبيق" : "Install the app";

  if (platform === "ios") {
    return (
      <Button asChild type="button" variant="outline" size="lg" className={className}>
        <Link href="/install">
          <Download className="h-4 w-4" />
          {label}
        </Link>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={className}
      onClick={async () => {
        const outcome = await install();
        if (outcome !== "accepted") router.push("/install");
      }}
    >
      <Download className="h-4 w-4" />
      {label}
    </Button>
  );
}
