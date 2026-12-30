"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Android app only: registers the phone for Firebase push, so messages and new
 * plans arrive while the app is closed. Registers once the user is signed in,
 * unregisters on the sign-in screen, and opens the right page when a
 * notification is tapped. No-op in a browser and in app versions before 1.3,
 * which don't have the plugin.
 */
type Handle = { remove: () => void };
type Perm = { receive: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type PushPlugin = {
  checkPermissions: () => Promise<Perm>;
  requestPermissions: () => Promise<Perm>;
  createChannel: (c: { id: string; name: string; description?: string; importance?: number; vibration?: boolean }) => Promise<void>;
  register: () => Promise<void>;
  addListener(e: "registration", cb: (t: { value: string }) => void): Promise<Handle> | Handle;
  addListener(e: "registrationError", cb: (err: unknown) => void): Promise<Handle> | Handle;
  addListener(
    e: "pushNotificationActionPerformed",
    cb: (a: { notification: { data?: Record<string, string> } }) => void,
  ): Promise<Handle> | Handle;
};

/** Must match ANDROID_CHANNEL_ID in lib/notifications/channels/fcm.ts. */
const CHANNEL_ID = "updates";
const TOKEN_KEY = "hercules:push-token";
const SIGNED_IN = /^\/(client|coach|admin)(\/|$)/;

function plugin(): PushPlugin | undefined {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { PushNotifications?: PushPlugin } } })
    .Capacitor;
  return cap?.isNativePlatform?.() ? cap.Plugins?.PushNotifications : undefined;
}

const api = (method: "POST" | "DELETE", token: string) =>
  fetch("/api/push/native", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      locale: document.documentElement.lang,
      appVersion: navigator.userAgent.match(/HerculesApp\/([\d.]+)/)?.[1],
    }),
  });

export function NativePush() {
  const pathname = usePathname() ?? "";
  const signedIn = SIGNED_IN.test(pathname);
  const signedOut = pathname === "/login" || pathname === "/";

  useEffect(() => {
    const push = plugin();
    if (!push) return;
    const handles: Handle[] = [];
    let gone = false;
    const keep = (h: Promise<Handle> | Handle) =>
      void Promise.resolve(h).then((x) => (gone ? x.remove() : handles.push(x)));

    keep(
      push.addListener("registration", ({ value }) => {
        localStorage.setItem(TOKEN_KEY, value);
        void api("POST", value).catch(() => {});
      }),
    );
    keep(push.addListener("registrationError", (err) => console.warn("[native-push] registration failed", err)));
    keep(
      push.addListener("pushNotificationActionPerformed", ({ notification }) => {
        const { link, notificationId } = notification.data ?? {};
        if (notificationId) {
          void fetch(`/api/notifications/${encodeURIComponent(notificationId)}/clicked`, { method: "POST", keepalive: true }).catch(() => {});
        }
        // Our own pages only.
        if (link && /^\/(?!\/)/.test(link)) window.location.href = link;
      }),
    );
    return () => {
      gone = true;
      handles.forEach((h) => h.remove());
    };
  }, []);

  useEffect(() => {
    const push = plugin();
    if (push && signedIn) void register(push);
  }, [signedIn]);

  // Signed out: this phone must stop receiving the previous account's messages.
  useEffect(() => {
    if (!signedOut || !plugin()) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    void api("DELETE", token)
      .then((r) => r.ok && localStorage.removeItem(TOKEN_KEY))
      .catch(() => {});
  }, [signedOut]);

  return null;
}

let asked = false;

async function register(push: PushPlugin) {
  try {
    const { enabled } = (await (await fetch("/api/push/native", { cache: "no-store" })).json()) as { enabled: boolean };
    if (!enabled) return;
    let perm = await push.checkPermissions();
    if (perm.receive !== "granted" && perm.receive !== "denied" && !asked) {
      asked = true; // once per launch, never nag
      perm = await push.requestPermissions();
    }
    if (perm.receive !== "granted") return;
    const ar = document.documentElement.lang === "ar";
    await push.createChannel({
      id: CHANNEL_ID,
      name: ar ? "الرسايل والتحديثات" : "Messages and updates",
      description: ar ? "رسايل جديدة وبرامج التمرين والتغذية" : "New messages, workout and nutrition plans",
      importance: 4,
      vibration: true,
    });
    await push.register();
  } catch (err) {
    console.warn("[native-push] setup failed", err);
  }
}
