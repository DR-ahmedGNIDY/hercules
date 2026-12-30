/**
 * Replaces the old notification dedupe index, which allowed each user only one
 * notification without a dedupe key. Changes indexes only, never documents.
 *
 *   npx tsx scripts/migrate-notification-index.mts           # show what would change
 *   npx tsx scripts/migrate-notification-index.mts --apply
 */
import fs from "node:fs";
if (!process.env.MONGODB_URI) {
  for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^(MONGODB_URI|MONGODB_DB)="?(.*?)"?$/);
    if (m) process.env[m[1]] = m[2];
  }
}
const mongoose = (await import("mongoose")).default;
mongoose.set("autoIndex", false);
const { Notification } = await import("@/models/Notification");
await mongoose.connect(process.env.MONGODB_URI!, { dbName: process.env.MONGODB_DB });
console.log("pending:", JSON.stringify(await Notification.diffIndexes()));
if (process.argv.includes("--apply")) {
  await Notification.syncIndexes();
  console.log("after:", JSON.stringify(await Notification.diffIndexes()));
}
await mongoose.disconnect();
