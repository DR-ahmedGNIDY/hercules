/**
 * Firebase push checks with a fake Firebase and a throwaway in-memory MongoDB:
 *
 *   npx tsx scripts/test-fcm.mts
 */
import { createVerify, generateKeyPairSync } from "node:crypto";
process.env.MONGOMS_DOWNLOAD_DIR ||= "G:\\mongo-memory-server-cache\\binaries";
process.env.TEMP = "G:\\mongo-memory-server-cache\\tmp";
process.env.TMP = "G:\\mongo-memory-server-cache\\tmp";
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const key = { project_id: "demo", client_email: "a@demo.iam", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) as string };
process.env.FIREBASE_SERVICE_ACCOUNT = Buffer.from(JSON.stringify(key)).toString("base64");
delete process.env.VAPID_PUBLIC_KEY;

const { MongoMemoryServer } = await import("mongodb-memory-server");
const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 120_000 } });
process.env.MONGODB_URI = mem.getUri();
process.env.MONGODB_DB = "fcm_test";

type Msg = { token: string; notification: { title: string; body?: string }; data: Record<string, string>; android: { priority: string; notification: { channel_id: string } } };
const sent: Msg[] = [];
let signIns = 0;
let jwtOk = false;
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
globalThis.fetch = (async (url: string, init: { body: string | URLSearchParams; headers?: Record<string, string> }) => {
  if (url.includes("oauth2")) {
    signIns++;
    const [h, p, s] = (init.body as URLSearchParams).get("assertion")!.split(".");
    jwtOk = createVerify("RSA-SHA256").update(`${h}.${p}`).verify(publicKey, s, "base64url");
    return reply(200, { access_token: "tok", expires_in: 3600 });
  }
  const { message } = JSON.parse(init.body as string) as { message: Msg };
  if (init.headers?.Authorization !== "Bearer tok" || !url.includes("/projects/demo/")) return reply(401, {});
  if (message.token.startsWith("dead")) return reply(404, { error: { status: "NOT_FOUND", message: "gone", details: [{ errorCode: "UNREGISTERED" }] } });
  sent.push(message);
  return reply(200, { name: "projects/demo/messages/1" });
}) as unknown as typeof fetch;

const mongoose = (await import("mongoose")).default;
const { parseServiceAccount } = await import("@/lib/notifications/channels/fcm");
const { isChannelAllowed } = await import("@/lib/notifications/preferences");
const { createNotification } = await import("@/lib/services/notifications");
const { Device } = await import("@/models/Device");
const { Notification } = await import("@/models/Notification");
const { NotificationDelivery } = await import("@/models/NotificationDelivery");

let failed = 0;
const check = (name: string, cond: unknown) => {
  console.log(`${cond ? "✓" : "✗"} ${name}`);
  if (!cond) failed++;
};
/** Fan-out runs detached; wait for its result instead of guessing a delay. */
async function until(fn: () => Promise<unknown>) {
  for (let i = 0; i < 100; i++) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

try {
  await (await import("@/lib/db")).connectToDatabase();
  check("key is read from raw JSON too", parseServiceAccount(JSON.stringify(key))?.project_id === "demo");
  check("a key with escaped line breaks works", parseServiceAccount(JSON.stringify({ ...key, private_key: key.private_key.replace(/\n/g, "\\n") }))?.private_key === key.private_key);
  check("a broken key is rejected, not thrown", parseServiceAccount("nope") === null && parseServiceAccount("") === null);

  const user = new mongoose.Types.ObjectId();
  const dev = (token: string, locale: string, u = user) => ({ user: u, platform: "android", transport: "fcm", credentials: { token }, credentialHash: token, locale });
  await Device.create([dev("phone-ar", "ar"), dev("dead-phone", "en"), dev("someone-else", "en", new mongoose.Types.ObjectId())]);

  await createNotification({ recipient: String(user), type: "new_message", titleAr: "رسالة جديدة", titleEn: "New message", link: "/client/messages" });
  const settled = await until(async () => (await NotificationDelivery.countDocuments({ channel: "fcm", status: { $in: ["sent", "failed"] } })) === 2);
  check("both of the user's phones were tried", settled);
  check("only this user's live phone received it", sent.length === 1 && sent[0].token === "phone-ar");
  check("text is in the phone's language", sent[0]?.notification.title === "رسالة جديدة");
  check("tapping knows where to go", sent[0]?.data.link === "/client/messages" && !!sent[0]?.data.notificationId);
  check("high priority on the app's channel", sent[0]?.android.priority === "HIGH" && sent[0]?.android.notification.channel_id === "updates");
  check("the sign-in token is signed correctly", jwtOk);
  check("uninstalled phone is retired", await until(() => Device.exists({ credentialHash: "dead-phone", disabledAt: { $ne: null } })));

  await createNotification({ recipient: String(user), type: "new_program", titleAr: "برنامج", titleEn: "Program", link: "/client/workout" });
  check("second notification is sent", await until(async () => sent.length === 2));
  check("the sign-in token is reused", signIns === 1);

  await createNotification({ recipient: String(user), type: "health_reminder", titleAr: "مية", titleEn: "Water" });
  await new Promise((r) => setTimeout(r, 400));
  check("water reminders are not doubled by push", sent.length === 2 && (await Notification.countDocuments({ type: "health_reminder" })) === 1);
  check("turning push off in settings covers the app", !isChannelAllowed({ channels: { web_push: false } }, "fcm", "new_message") && isChannelAllowed(null, "fcm", "new_message"));
} finally {
  await mongoose.disconnect();
  await mem.stop();
}
console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
process.exit(failed ? 1 : 0);
