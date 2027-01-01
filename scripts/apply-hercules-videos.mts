/**
 * Points the library's Fitxnet-marked videos at the HERCULES-marked copies.
 * New files go to their own Cloudinary folder; the old ones are left alone
 * because other apps use them. The old links are saved first, for undoing.
 *
 *   npx tsx scripts/apply-hercules-videos.mts            # show what would change
 *   npx tsx scripts/apply-hercules-videos.mts --apply
 *   npx tsx scripts/apply-hercules-videos.mts --undo
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^(MONGODB_URI|MONGODB_DB|CLOUDINARY_[A-Z_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const SRC = "تمارين - علامة HERCULES";
const FOLDER = "hercules/system/exercises";
const BACKUP = path.join(SRC, "old-links.json");
type Link = { id: string; videoUrl: string; videoPublicId: string | null };

const slugOf = (en: string) => "fitxnet-" + en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// The import script's table is what the uploaded names were made from.
const table = new Map([...fs.readFileSync("scripts/import-fitxnet-videos.mts", "utf8").matchAll(/^\s{2}"([^"]+)": "([^"]+)",$/gm)].map((m) => [m[1], slugOf(m[2])]));
const files = new Map<string, string>();
for (const f of fs.readdirSync(SRC, { recursive: true }).map(String).filter((f) => f.endsWith(".mp4") && !f.endsWith(".part.mp4"))) {
  const slug = table.get(path.basename(f, ".mp4"));
  if (!slug) console.log("no English name:", f);
  else if (files.has(slug)) throw new Error(`Two files for ${slug}`);
  else files.set(slug, path.join(SRC, f));
}

const mongoose = (await import("mongoose")).default;
mongoose.set("autoIndex", false);
const { Exercise } = await import("@/models/Exercise");
await mongoose.connect(process.env.MONGODB_URI!, { dbName: process.env.MONGODB_DB });
const col = Exercise.collection;

async function upload(file: string, publicId: string) {
  const params: Record<string, string> = { folder: FOLDER, overwrite: "true", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append("api_key", process.env.CLOUDINARY_API_KEY!);
  form.append("signature", createHash("sha1").update(toSign + process.env.CLOUDINARY_API_SECRET).digest("hex"));
  form.append("file", new Blob([fs.readFileSync(file)], { type: "video/mp4" }));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload`, { method: "POST", body: form });
  const body = (await res.json()) as { secure_url?: string; public_id?: string; error?: { message: string } };
  if (!res.ok || !body.secure_url) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  return { url: body.secure_url, publicId: body.public_id! };
}

if (process.argv.includes("--undo")) {
  const links = JSON.parse(fs.readFileSync(BACKUP, "utf8")) as Link[];
  for (const l of links) await col.updateOne({ _id: new mongoose.Types.ObjectId(l.id) }, { $set: { videoUrl: l.videoUrl, videoPublicId: l.videoPublicId } });
  console.log(`restored ${links.length}`);
} else {
  const docs = await col.find({ videoUrl: /\/fitxnet-[^/]+\.mp4$/, isSystemExercise: true }).project({ videoUrl: 1, videoPublicId: 1, nameEn: 1 }).toArray();
  const jobs = docs.filter((d) => !d.videoUrl.includes(`/${FOLDER}/`)).map((d) => ({ d, slug: path.basename(d.videoUrl, ".mp4") }));
  const missing = jobs.filter((j) => !files.has(j.slug));
  const used = new Set(docs.map((d) => path.basename(d.videoUrl, ".mp4")));
  console.log(`exercises ${docs.length}, to change ${jobs.length}, without a new video ${missing.length}, new videos not in the library ${[...files.keys()].filter((s) => !used.has(s)).length}`);
  for (const m of missing) console.log("  missing:", m.d.nameEn, m.slug);
  if (process.argv.includes("--apply")) {
    const old: Link[] = fs.existsSync(BACKUP) ? JSON.parse(fs.readFileSync(BACKUP, "utf8")) : [];
    const known = new Set(old.map((l) => l.id));
    for (const { d } of jobs) if (!known.has(String(d._id))) old.push({ id: String(d._id), videoUrl: d.videoUrl, videoPublicId: d.videoPublicId ?? null });
    fs.writeFileSync(BACKUP, JSON.stringify(old, null, 1));
    const queue = jobs.filter((j) => files.has(j.slug));
    let done = 0, failed = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let j; (j = queue.shift()); ) {
        try {
          const { url, publicId } = await upload(files.get(j.slug)!, j.slug);
          await col.updateOne({ _id: j.d._id, videoUrl: j.d.videoUrl }, { $set: { videoUrl: url, videoPublicId: publicId } });
          done++;
        } catch (e) {
          failed++;
          console.error("failed:", j.slug, e instanceof Error ? e.message : e);
        }
      }
    }));
    console.log(`changed ${done}, failed ${failed}`);
  }
}
await mongoose.disconnect();
process.exit(0);
