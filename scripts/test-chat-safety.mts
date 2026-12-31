/**
 * Chat blocking and reporting:  npx tsx scripts/test-chat-safety.mts
 */
process.env.MONGOMS_DOWNLOAD_DIR ||= "G:\\mongo-memory-server-cache\\binaries";
process.env.TEMP = process.env.TMP = "G:\\mongo-memory-server-cache\\tmp";
const { MongoMemoryServer } = await import("mongodb-memory-server");
const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 120_000 } });
process.env.MONGODB_URI = mem.getUri();
process.env.MONGODB_DB = "chat_safety_test";
const mongoose = (await import("mongoose")).default;
await (await import("@/lib/db")).connectToDatabase();
const { User } = await import("@/models/User");
const { Conversation } = await import("@/models/Message");
const { MessageReport } = await import("@/models/MessageReport");
const { Notification } = await import("@/models/Notification");
const { sendMessage, getOrCreateConversation } = await import("@/lib/services/messages");
const { setBlocked, reportConversation, listReports, resolveReport } = await import("@/lib/services/message-safety");

let failed = 0;
const check = (name: string, cond: unknown) => { console.log(`${cond ? "✓" : "✗"} ${name}`); if (!cond) failed++; };
const code = (p: Promise<unknown>) => p.then(() => "ok", (e) => e.code ?? String(e));

const [coach, client, other, admin] = Array.from({ length: 4 }, () => new mongoose.Types.ObjectId());
await User.collection.insertMany([
  { _id: coach, role: "coach", name: "Coach", username: "c" },
  { _id: client, role: "client", name: "Client", username: "k", clientProfile: { coach } },
  { _id: other, role: "client", name: "Other", username: "o", clientProfile: { coach } },
  { _id: admin, role: "super_admin", name: "Admin", username: "a" },
] as never);
const id = String((await getOrCreateConversation(String(coach), String(client)))._id);
const say = (who: "coach" | "client", text: string) => code(sendMessage(id, String(who === "coach" ? coach : client), who, { text }));

check("both can write at first", (await say("client", "hi")) === "ok" && (await say("coach", "hello")) === "ok");
await setBlocked(id, String(client), "client", true);
check("after the client blocks, the coach can't write", (await say("coach", "x")) === "CHAT_BLOCKED");
check("nor can the client", (await say("client", "x")) === "CHAT_BLOCKED");
await setBlocked(id, String(coach), "coach", false);
check("the coach can't lift the client's block", (await say("coach", "x")) === "CHAT_BLOCKED");
check("a stranger can't block this chat", (await code(setBlocked(id, String(other), "client", true))) === "FORBIDDEN");
await setBlocked(id, String(client), "client", false);
check("unblocking restores the chat", (await say("coach", "again")) === "ok");

check("a stranger can't report this chat", (await code(reportConversation(id, String(other), "client", { reason: "spam" }))) === "FORBIDDEN");
for (let i = 0; i < 25; i++) await say("client", `m${i}`);
const before = await Notification.countDocuments({ recipient: coach });
await reportConversation(id, String(client), "client", { reason: "harassment", details: "  bad words  " });
const r = await MessageReport.findOne().lean();
check("the report keeps the latest 20 messages in order", r?.messages.length === 20 && r.messages[19].text === "m24" && r.messages[0].text === "m5");
check("reason and details are kept", r?.reason === "harassment" && r.details === "bad words" && r.reporterRole === "client");
check("the admin is told", (await Notification.countDocuments({ recipient: admin, link: "/admin/reports" })) === 1);
check("the reported coach is not told", (await Notification.countDocuments({ recipient: coach })) === before);
check("the admin sees names", (await listReports())[0].client as unknown && ((await listReports())[0].client as unknown as { name: string }).name === "Client");
await resolveReport(String(r!._id));
check("a report can be marked reviewed", !!(await MessageReport.findOne().lean())?.resolvedAt);
check("one conversation only", (await Conversation.countDocuments()) === 1);

console.log(failed ? `\n${failed} failed` : "\nall checks passed");
await mongoose.disconnect();
await mem.stop();
process.exit(failed ? 1 : 0);
