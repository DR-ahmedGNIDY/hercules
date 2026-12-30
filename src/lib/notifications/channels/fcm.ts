import { createSign } from "crypto";
import type { ChannelAdapter, DeliveryOutcome, DeliveryTarget, NotificationPayload } from "./types";

/**
 * Firebase Cloud Messaging adapter: reaches the Android app even when it is
 * closed. The ONLY file that knows the FCM HTTP v1 protocol; it needs a single
 * signed token request, so there is no firebase-admin dependency.
 *
 * FIREBASE_SERVICE_ACCOUNT holds the service-account key file from the Firebase
 * console, as the raw JSON or base64 of it.
 */
interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

/** Notification channel created by the app (components/providers/native-push.tsx). */
export const ANDROID_CHANNEL_ID = "updates";

export function parseServiceAccount(raw = process.env.FIREBASE_SERVICE_ACCOUNT): ServiceAccount | null {
  if (!raw?.trim()) return null;
  try {
    const text = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const a = JSON.parse(text) as Partial<ServiceAccount>;
    if (!a.project_id || !a.client_email || !a.private_key) return null;
    // Some dashboards store the key's line breaks as literal "\n".
    return { project_id: a.project_id, client_email: a.client_email, private_key: a.private_key.replace(/\\n/g, "\n") };
  } catch {
    return null;
  }
}

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const TIMEOUT_MS = 10_000;
let cached: { token: string; expiresAt: number } | null = null;

async function accessToken(account: ServiceAccount): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: TOKEN_URL,
    iat,
    exp: iat + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !json.access_token) throw new Error(`FCM sign-in failed: ${json.error ?? res.status}`);
  cached = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cached.token;
}

interface FcmError {
  error?: { message?: string; status?: string; details?: { errorCode?: string }[] };
}

export const fcmAdapter: ChannelAdapter = {
  channel: "fcm",
  mode: "async",

  async send(target: DeliveryTarget, payload: NotificationPayload): Promise<DeliveryOutcome> {
    const account = parseServiceAccount();
    if (!account) return { status: "failed", error: "FCM not configured" };
    const token = target.credentials?.token;
    if (!token) return { status: "failed", error: "Missing FCM token", gone: true };

    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken(account)}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: payload.title, ...(payload.body ? { body: payload.body } : {}) },
          data: { ...payload.data, ...(payload.link ? { link: payload.link } : {}) },
          android: {
            priority: "HIGH",
            notification: { channel_id: ANDROID_CHANNEL_ID, icon: "ic_stat_notify", color: "#FFD500" },
          },
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await res.json().catch(() => ({}))) as FcmError & { name?: string };
    if (res.ok) return { status: "sent", providerMessageId: json.name };

    if (res.status === 401) cached = null;
    const code = json.error?.details?.find((d) => d.errorCode)?.errorCode ?? json.error?.status ?? String(res.status);
    const message = json.error?.message ?? "";
    // App removed, token replaced, or a token from another Firebase project.
    const gone =
      code === "UNREGISTERED" ||
      code === "SENDER_ID_MISMATCH" ||
      (code === "INVALID_ARGUMENT" && /registration token/i.test(message));
    return { status: "failed", error: `${code} ${message}`.trim(), gone };
  },
};
