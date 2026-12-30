/**
 * Account deletion must leave nothing behind (it's what /privacy promises):
 *
 *   npx tsx scripts/test-client-deletion.mts
 *
 * Plants one document about the client in EVERY model that references a
 * client/user/recipient, so a new model that deletion forgets fails here.
 */
process.env.MONGOMS_DOWNLOAD_DIR ||= "G:\\mongo-memory-server-cache\\binaries";
process.env.TEMP = "G:\\mongo-memory-server-cache\\tmp";
process.env.TMP = "G:\\mongo-memory-server-cache\\tmp";

const { MongoMemoryServer } = await import("mongodb-memory-server");
const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 120_000 } });
process.env.MONGODB_URI = mem.getUri();
process.env.MONGODB_DB = "client_deletion_test";
process.env.CLOUDINARY_CLOUD_NAME = "test";
process.env.CLOUDINARY_API_KEY = "key";
process.env.CLOUDINARY_API_SECRET = "secret";

const destroyed: string[] = [];
globalThis.fetch = (async (_url: unknown, init: { body: URLSearchParams }) => {
  destroyed.push(init.body.get("public_id")!);
  return new Response(JSON.stringify({ result: "ok" }));
}) as unknown as typeof fetch;

const mongoose = (await import("mongoose")).default;
const { readdirSync } = await import("node:fs");
for (const f of readdirSync("src/models")) if (f !== "index.ts") await import(`@/models/${f.replace(/\.ts$/, "")}`);
const { purgeClient } = await import("@/lib/services/client-deletion");

let failed = 0;
function check(name: string, cond: unknown) {
  console.log(`${cond ? "✓" : "✗"} ${name}`);
  if (!cond) failed++;
}

try {
  await (await import("@/lib/db")).connectToDatabase();
  const id = () => new mongoose.Types.ObjectId();
  const [gone, stays, coach] = [id(), id(), id()];
  const createdAt = new Date(Date.now() - 86_400_000);
  const users = mongoose.models.User.collection;
  await users.insertMany([
    { _id: gone, name: "Mona Ali", role: "client", username: "a", clientProfile: { coach }, createdAt },
    { _id: stays, name: "Sara Omar", role: "client", username: "b", clientProfile: { coach }, createdAt },
  ]);

  const KEYS = ["client", "user", "userId", "recipient"];
  const planted: string[] = [];
  for (const [name, model] of Object.entries(mongoose.models)) {
    const key = KEYS.find((k) => model.schema.path(k));
    if (!key) continue;
    planted.push(name);
    for (const who of [gone, stays]) {
      // Raw inserts: only the reference matters here, not the other fields.
      await model.collection.insertOne({ [key]: who, coach, credentialHash: `${who}`, fingerprint: `${who}`, marker: 1 });
    }
  }
  console.log(`  planted in: ${planted.join(", ")}`);

  const M = mongoose.models;
  const convo = (await M.Conversation.collection.findOne({ client: gone }))!._id;
  const own = `hercules/clients/${gone}/`;
  await M.Message.collection.insertMany([
    { conversation: convo, sender: gone, senderRole: "client", attachments: [{ url: "u", publicId: `${own}messages/1` }, { url: "u", publicId: `hercules/clients/${stays}/progress/stolen` }] },
    { conversation: convo, sender: coach, senderRole: "coach", attachments: [{ url: "u", publicId: "hercules/coach/c/messages/2" }] },
  ]);
  await M.ProgressEntry.collection.insertOne({ client: gone, photos: { front: { url: "u", publicId: `${own}progress/3` } } });
  await M.NutritionImagePlan.collection.insertOne({ client: gone, images: [{ url: "u", publicId: "hercules/coach/c/nutrition/4" }] });
  await M.CheckinForm.collection.insertOne({ coach, assignedClients: [gone, stays] });
  await M.Notification.collection.insertMany([
    { recipient: coach, titleAr: "طلب اشتراك جديد: Mona Ali — شهر", link: "/coach/requests", createdAt: new Date() },
    { recipient: coach, titleAr: "x", link: `/coach/clients/${gone}`, createdAt: new Date() },
    { recipient: coach, titleAr: "طلب اشتراك جديد: Sara Omar — شهر", link: "/coach/requests", createdAt: new Date() },
  ]);

  await purgeClient(gone.toString());

  for (const [name, model] of Object.entries(M)) {
    const docs = await model.collection.find({}).toArray();
    const left = docs.filter((d) => JSON.stringify(d).includes(gone.toString()) || JSON.stringify(d).includes("Mona Ali"));
    if (planted.includes(name) || left.length) check(`${name}: nothing left of the deleted client`, left.length === 0);
    if (planted.includes(name)) check(`${name}: the other client is untouched`, docs.some((d) => JSON.stringify(d).includes(stays.toString())));
  }
  check("messages are gone", (await M.Message.collection.countDocuments({ conversation: convo })) === 0);
  check("the coach keeps the other client's notification", (await M.Notification.collection.countDocuments({ recipient: coach })) === 1);
  check("own and coach-sent files are destroyed", destroyed.sort().join() === ["hercules/coach/c/messages/2", "hercules/coach/c/nutrition/4", `${own}messages/1`, `${own}progress/3`].sort().join());
  check("a file id borrowed from another client is not destroyed", !destroyed.some((d) => d.includes("stolen")));
} finally {
  await mongoose.disconnect();
  await mem.stop();
}

console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
process.exit(failed ? 1 : 0);
