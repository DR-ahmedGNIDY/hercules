/**
 * Flags library exercises that can be done at home (isHomeFriendly = true) so
 * they also show under the "تمارين منزلية" filter, without touching their
 * muscle category. Safe to re-run: it sets the flag from scratch each time
 * for the exercises it knows about and leaves coach edits on others alone.
 *
 *  - Fitxnet:          hand-picked list below (bodyweight, towel, backpack, bands, bottles, pull-up bar).
 *  - free-exercise-db: by the dataset's equipment field (body only / bands / balls / foam roll).
 *  - Manual (coach-added): hand-picked ids below.
 *
 * Dumbbell/kettlebell moves are left out on purpose — the coach can tick
 * "ينفع يتعمل في البيت" on any of them from the exercise form.
 *
 * Run with: npx tsx scripts/tag-home-exercises.mts
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  const file = readFileSync(resolve(process.cwd(), ".env.local"), "utf-8");
  for (const line of file.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    let val = m[2].trim();
    if (/^(["']).*\1$/.test(val)) val = val.slice(1, -1);
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}
loadEnv();

const FITXNET_HOME = [
  // batch 1–2
  "صدر/ضغط على الركب", "صدر/ضغط مائل على البنش", "صدر/ضغط بأيدي واسعة", "صدر/ضغط عادي",
  "صدر/ضغط مقلوب والرجل على البنش", "صدر/ضغط 2",
  "رجل أمامية/جلوس على الحائط", "رجل أمامية/صعود على البنش", "رجل أمامية/سكوات بوزن الجسم",
  "رجل أمامية/طعن", "رجل أمامية/بلغاري سبليت سكوات",
  "رجل خلفية/رومانيان ديدلفت برجل واحدة", "سمانة/رفع سمانة واقف",
  "مؤخرة/ركلة خلفية على الأربع", "مؤخرة/رفع رجل جانبي نايم", "مؤخرة/جلوت بريدج", "مؤخرة/مشي جانبي بالأستك",
  "ظهر/عقلة", "ظهر/عقلة واسعة", "ظهر/عقلة قبضة عكسية", "ظهر/عقلة قبضة ضيقة",
  "ظهر/سوبرمان", "ظهر/تجديف معكوس تحت الترابيزة", "ظهر/تجديف بالفوطة على الباب",
  "تراي/ضغط قبضة ضيقة", "تراي/ديبس على البنش", "تراي/ضغط دايموند",
  "كتف/بايك بوش اب", "كتف/ضغط وقوف على الإيدين على الحائط",
  // batch 3
  "كارديو/متسلق الجبل", "كارديو/متسلق الجبل 2", "كارديو/بيربي", "جسم كامل/إنش وورم",
  "بطن/رفع الركب معلق على العقلة", "بطن/روسيان تويست بالطارة", "بطن/عجلة البطن على الركب",
  "بطن/في أب", "بطن/رفرفة الرجلين نايم", "بطن/بيرد دوج", "بطن/لمس القدمين نايم",
  "بطن/فتح وضم الرجلين لأعلى", "بطن/سيت أب", "بطن/مقص الرجلين جالس", "بطن/بايسكل كرانش",
  "صدر/ضغط مع تمدد الكوبرا", "صدر/ضغط مع نزول الركب", "صدر/ضغط مع مد الذراع", "صدر/ضغط 3",
  "صدر/ضغط على الحائط", "صدر/ضغط مع لمس الكتف", "صدر/تفتيح صدر بالفوطة", "صدر/ضغط على إطار الباب",
  "ظهر/تجديف بالشنطة", "ظهر/تجديف بالشنطة بذراع واحدة", "ظهر/فتح الذراعين نايم على البطن",
  "ظهر/فتح الذراعين نايم على البطن 2", "ظهر/سحب الفوطة نايم على البطن", "ظهر/سوبرمان 2",
  "ظهر/سوبرمان مع سحب الذراعين", "ظهر/بول أوفر بالشنطة",
  "كتف/فتح الأستك للجانبين", "كتف/انزلاق الذراعين على الحائط", "كتف/ضغط كتف بالشنطة",
  "كتف/رفرفة جانبي بزجاجات المية", "كتف/رفرفة أمامي بزجاجة المية", "كتف/رفرفة خلفي بزجاجات المية",
  "باي/باي بالأستك", "باي/باي بالشنطة",
  "رجل أمامية/سكوات على الكرسي", "رجل أمامية/سكوات بالشنطة", "رجل أمامية/سكوات بوزن الجسم 2",
  "رجل أمامية/طعن جانبي", "رجل أمامية/طعن خلفي", "رجل أمامية/طعن بالقفز",
  "رجل خلفية/رومانيان ديدلفت بالشنطة", "رجل خلفية/ليج كيرل بالفوطة",
  "سمانة/رفع سمانة جالس بالشنطة", "مؤخرة/جلوت بريدج 2", "مؤخرة/هيب ثرست على الكنبة",
];

/** Coach-added exercises (no importSource) that need no gym equipment. */
const MANUAL_HOME_IDS = [
  "6af9b0031ca8b8671b423fb1", // سكوات قفز
  "6af9b0031ca8b8671b423fa5", // Spine mobility
  "6af9b0031ca8b8671b423fa7", // Warm up band
  "6af9b0031ca8b8671b423fa8", // Y T W مرونه كتف
  "6af9b0031ca8b8671b423fa4", // Upper body warm up
  "6af9b0031ca8b8671b423fa9", // Shoulder mobility
  "6af9b0031ca8b8671b423fab", // Dynamic stretch
  "6af9b0031ca8b8671b423fa3", // Warm up lower body
  "6af9b0031ca8b8671b423faa", // Calf raises
  "6af9b0031ca8b8671b423fa6", // Prone swimmer
  "6af9b0031ca8b8671b424315", // Side plank
  "6af9b0031ca8b8671b424338", // استرتش جلوتس
  "6af9b0031ca8b8671b42433a", // استرتش خلفيه
  "6af9b0031ca8b8671b424318", // Mobility - advanced
  "6af9b0031ca8b8671b424327", // Running from a prone position
  "6af9b0031ca8b8671b42432b", // Running with raised knees
  "6af9b0031ca8b8671b424366", // Broad jump
  "6af9b0031ca8b8671b424367", // Burpee
  "6af9b0031ca8b8671b42436a", // Bulgarian lunge
  "6af9b0031ca8b8671b424317", // Mobility - general
  "6af9b0031ca8b8671b424322", // Rear elevated feet split squat
  "6af9b0031ca8b8671b424325", // Leg swing
  "6af9b0031ca8b8671b424326", // Lying prone and raising the feet
  "6af9b0031ca8b8671b42436c", // Lunge
  "6af9b0031ca8b8671b42437d", // Jump
  "6af9b0031ca8b8671b424321", // Alternative lateral lunges
  "6af9b0031ca8b8671b42432d", // Y T W
  "6af9b0031ca8b8671b424341", // Cat cow
  "6af9b0031ca8b8671b42437c", // Explosive jump squats
  "6af9b0031ca8b8671b424323", // Single leg deadlift - basic
  "6af9b0031ca8b8671b424324", // Bridge
  "6af9b0031ca8b8671b42432a", // Alternating jump + knee bend
  "6af9b0031ca8b8671b424330", // Vertical jump
  "6af9b0031ca8b8671b424332", // Ankle mobility
  "6af9b0031ca8b8671b42433b", // Bridge single leg
  "6af9b0031ca8b8671b42433e", // استرتش لمشط القدم
  "6af9b0031ca8b8671b424376", // Push up
  "6af9b0031ca8b8671b424378", // Cobra push up
  "6af9b0031ca8b8671b424329", // Squat jump
  "6af9b0031ca8b8671b424339", // استرتش هيب فليكسور
  "6af9b0031ca8b8671b42433c", // Y raises
  "6af9b0031ca8b8671b424364", // Jump squat
  "6af9b0031ca8b8671b424319", // Bird dog
  "6af9b0031ca8b8671b42431f", // Backward lunges
  "6af9b0031ca8b8671b42433d", // Hollow holds
  "6af9b0031ca8b8671b424316", // Squat
  "6af9b0031ca8b8671b424335", // Leg raises
];

const FEDB_HOME_EQUIPMENT = new Set(["body only", "bands", "exercise ball", "medicine ball", "foam roll"]);

// Windows DNS sometimes refuses SRV lookups — resolve via nslookup instead.
async function ensureResolvable() {
  const uri = process.env.MONGODB_URI;
  if (!uri?.startsWith("mongodb+srv://")) return;
  const { execFileSync } = await import("node:child_process");
  const m = uri.match(/^mongodb\+srv:\/\/([^@]+)@([^/?]+)\/?([^?]*)(\?.*)?$/);
  if (!m) throw new Error("Unrecognized MONGODB_URI format");
  const [, userinfo, host, db, query] = m;
  const srvOut = execFileSync("nslookup", ["-type=SRV", `_mongodb._tcp.${host}`], { encoding: "utf-8" });
  const hosts = [...srvOut.matchAll(/svr hostname\s*=\s*(\S+)/g)].map((x) => `${x[1]}:27017`);
  if (!hosts.length) return;
  const txtOut = execFileSync("nslookup", ["-type=TXT", host], { encoding: "utf-8" });
  const txt = txtOut.match(/"([^"]+)"/)?.[1] ?? "";
  const params = new URLSearchParams((query ?? "?").replace(/^\?/, ""));
  params.set("ssl", "true");
  process.env.MONGODB_URI = `mongodb://${userinfo}@${hosts.join(",")}/${db}?${txt}&${params.toString()}`;
}

async function main() {
  await ensureResolvable();
  const { connectToDatabase } = await import("@/lib/db");
  const { Exercise } = await import("@/models/Exercise");
  await connectToDatabase();

  // Fitxnet
  const fx = await Exercise.updateMany(
    { importSource: "fitxnet", externalId: { $in: FITXNET_HOME } },
    { $set: { isHomeFriendly: true } },
  );
  if (fx.matchedCount !== FITXNET_HOME.length)
    console.warn(`Fitxnet: matched ${fx.matchedCount} of ${FITXNET_HOME.length} listed`);

  // Manual
  const man = await Exercise.updateMany({ _id: { $in: MANUAL_HOME_IDS } }, { $set: { isHomeFriendly: true } });

  // free-exercise-db by equipment
  const res = await fetch("https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json");
  if (!res.ok) throw new Error(`free-exercise-db fetch failed: ${res.status}`);
  const raw = (await res.json()) as { id: string; equipment: string | null; category: string }[];
  const fedbIds = raw
    .filter((e) => (e.equipment ? FEDB_HOME_EQUIPMENT.has(e.equipment) : e.category === "stretching"))
    .map((e) => `freeexercisedb-${e.id}`);
  const fe = await Exercise.updateMany(
    { importSource: "free-exercise-db", externalId: { $in: fedbIds } },
    { $set: { isHomeFriendly: true } },
  );

  const total = await Exercise.countDocuments({ isHomeFriendly: true });
  console.log(`Fitxnet ${fx.matchedCount}, manual ${man.matchedCount}, free-exercise-db ${fe.matchedCount} → ${total} home exercises`);
  const mongoose = (await import("mongoose")).default;
  await mongoose.connection.close();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
