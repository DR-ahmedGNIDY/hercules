"use client";

import { useCallback, useEffect, useState } from "react";

/** Chrome's install prompt event (not yet in the TS DOM lib). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type Platform = "android" | "ios" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  // iPadOS reports itself as Mac; touch support tells them apart.
  if (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return "other";
}

/** True inside the installed PWA, or inside the Android APK shell (its WebView user agent). */
function detectRunningAsApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    navigator.userAgent.includes("HerculesApp/")
  );
}

/**
 * Install-as-app (PWA) state shared by the /install page and the login screen.
 *
 * - `platform` is null until mounted (avoids SSR mismatch).
 * - `canPrompt` is true when Chrome/Edge offered its native install prompt.
 * - `install()` shows that prompt and resolves to "accepted" | "dismissed" | "unavailable"
 *   ("unavailable" = no prompt on this browser: show manual steps instead).
 */
export function usePwaInstall() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [runningAsApp, setRunningAsApp] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setRunningAsApp(detectRunningAsApp());

    // Installability needs an active service worker; the site's sw.js otherwise only registers for push.
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!promptEvent) return "unavailable";
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    setPromptEvent(null); // a prompt event can only be used once
    if (outcome === "accepted") setInstalled(true);
    return outcome;
  }, [promptEvent]);

  return { platform, runningAsApp, canPrompt: promptEvent !== null, installed, install };
}
