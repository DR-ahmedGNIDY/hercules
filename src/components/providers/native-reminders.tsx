"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Android app only: mirrors the signed-in client's water / vitamin reminders
 * into on-device local notifications (@capacitor/local-notifications), so they
 * fire on time even offline or when the app is closed. Re-syncs on launch, on
 * resume, on navigation (throttled) and whenever reminders or today's
 * progress change (`hercules:reminders-changed`). No-op in a normal browser.
 */
export const REMINDERS_CHANGED_EVENT = "hercules:reminders-changed";

/** Ask the app (if any) to re-sync its local reminder notifications. */
export function notifyRemindersChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(REMINDERS_CHANGED_EVENT));
}

type Handle = { remove: () => void };
type Perm = { display: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type LocalNotificationsPlugin = {
  checkPermissions: () => Promise<Perm>;
  requestPermissions: () => Promise<Perm>;
  createChannel?: (c: { id: string; name: string; description?: string; importance?: number; vibration?: boolean }) => Promise<void>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
  cancel: (o: { notifications: { id: number }[] }) => Promise<void>;
  schedule: (o: {
    notifications: {
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; allowWhileIdle?: boolean };
      channelId?: string;
      smallIcon?: string;
      extra?: Record<string, string>;
    }[];
  }) => Promise<unknown>;
  addListener: (
    e: "localNotificationActionPerformed",
    cb: (a: { notification: { extra?: { url?: string } } }) => void,
  ) => Promise<Handle> | Handle;
};
type Bridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    LocalNotifications?: LocalNotificationsPlugin;
    App?: { addListener: (e: "resume", cb: () => void) => Promise<Handle> | Handle };
  };
};

const CHANNEL_ID = "reminders";
const MIN_GAP_MS = 60_000;

export function NativeReminders() {
  const pathname = usePathname();

  // Launch, resume, explicit change events.
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
    const ln = cap?.isNativePlatform?.() ? cap.Plugins?.LocalNotifications : undefined;
    if (!ln) return;

    const handles: Handle[] = [];
    const keep = (h: Promise<Handle> | Handle | undefined) => h && Promise.resolve(h).then((x) => handles.push(x));

    keep(
      ln.addListener("localNotificationActionPerformed", ({ notification }) => {
        const url = notification.extra?.url;
        if (url && url.startsWith("/")) window.location.href = url;
      }),
    );
    keep(cap?.Plugins?.App?.addListener("resume", () => void sync(ln, true)));
    const onChange = () => void sync(ln, true);
    window.addEventListener(REMINDERS_CHANGED_EVENT, onChange);
    void sync(ln, true);

    return () => {
      window.removeEventListener(REMINDERS_CHANGED_EVENT, onChange);
      handles.forEach((h) => h.remove());
    };
  }, []);

  // Navigation (e.g. right after login) — throttled.
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
    const ln = cap?.isNativePlatform?.() ? cap.Plugins?.LocalNotifications : undefined;
    if (ln && pathname?.startsWith("/client")) void sync(ln, false);
  }, [pathname]);

  return null;
}

let lastSync = 0;
let running: Promise<void> | null = null;
let channelReady = false;

async function sync(ln: LocalNotificationsPlugin, force: boolean) {
  if (!force && Date.now() - lastSync < MIN_GAP_MS) return;
  if (running) return running;
  running = (async () => {
    try {
      const res = await fetch("/api/me/reminders", { cache: "no-store", credentials: "same-origin" });
      // Signed out → clear anything left from the previous account.
      const schedule: { at: string; title: string; body: string }[] =
        res.status === 401 ? [] : res.ok ? ((await res.json()).schedule ?? []) : (null as never);
      if (schedule === null) return; // server hiccup — keep what's scheduled

      if (schedule.length) {
        let perm = await ln.checkPermissions();
        if (perm.display !== "granted" && perm.display !== "denied") perm = await ln.requestPermissions();
        if (perm.display !== "granted") return;
        if (!channelReady && ln.createChannel) {
          const ar = document.documentElement.lang === "ar";
          await ln.createChannel({
            id: CHANNEL_ID,
            name: ar ? "تذكير المياه والفيتامينات" : "Water & vitamin reminders",
            description: ar ? "مواعيد شرب المياه والفيتامينات" : "Water and vitamin reminder times",
            importance: 4,
            vibration: true,
          });
          channelReady = true;
        }
      }

      const pending = await ln.getPending();
      if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      if (!schedule.length) return;

      await ln.schedule({
        notifications: schedule.map((n, i) => ({
          id: 1000 + i,
          title: n.title,
          body: n.body,
          schedule: { at: new Date(n.at), allowWhileIdle: true },
          channelId: CHANNEL_ID,
          smallIcon: "ic_stat_notify",
          extra: { url: "/client/reminders" },
        })),
      });
      lastSync = Date.now();
    } catch (err) {
      console.warn("[native-reminders] sync failed", err);
    } finally {
      running = null;
    }
  })();
  return running;
}
