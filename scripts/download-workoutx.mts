/**
 * Download the WorkoutX exercise catalog + GIFs to a local folder
 * (data/workoutx/, gitignored). Resumable: already-downloaded GIFs are
 * skipped, so re-running later (next month's quota) continues where it left off.
 *
 * GIFs are fetched in popularity order (most popular first).
 * Stops before the monthly quota runs out (reads x-quota-remaining) and
 * respects the 30 req/min rate limit.
 *
 * Run with:  npx tsx scripts/download-workoutx.mts [--reserve=5]
 * Key:       WORKOUTX_API_KEY in .env.local (or env).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const API = "https://api.workoutxapp.com/v1";
const OUT = resolve(process.cwd(), "data/workoutx");
const GIF_DIR = join(OUT, "gifs");
const CATALOG = join(OUT, "exercises.json");
const DELAY_MS = 2200; // 30 req/min limit -> ~27/min to be safe
const reserve = Number(process.argv.find((a) => a.startsWith("--reserve="))?.split("=")[1] ?? 5);

function loadEnv() {
  if (process.env.WORKOUTX_API_KEY) return;
  try {
    const file = readFileSync(resolve(process.cwd(), ".env.local"), "utf-8");
    for (const line of file.split(/\r?\n/)) {
      const m = line.match(/^\s*WORKOUTX_API_KEY\s*=\s*(.*)\s*$/);
      if (m) process.env.WORKOUTX_API_KEY = m[1].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
loadEnv();
const KEY = process.env.WORKOUTX_API_KEY;
if (!KEY) throw new Error("WORKOUTX_API_KEY is missing");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let quotaRemaining = Infinity;

async function get(url: string): Promise<Response> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "X-WorkoutX-Key": KEY! } });
    const q = res.headers.get("x-quota-remaining");
    if (q !== null) quotaRemaining = Number(q);
    if (res.status === 429) {
      console.log("  rate limited, waiting 60s...");
      await sleep(60_000);
      continue;
    }
    return res;
  }
  throw new Error(`Rate limited repeatedly: ${url}`);
}

type Exercise = { id: string; name: string; gifUrl: string; popularityRank?: number; [k: string]: unknown };

async function loadCatalog(): Promise<Exercise[]> {
  if (existsSync(CATALOG)) {
    const saved = JSON.parse(readFileSync(CATALOG, "utf-8")) as Exercise[];
    console.log(`Catalog already saved (${saved.length} exercises) — no requests used.`);
    return saved;
  }
  const all: Exercise[] = [];
  let total = Infinity;
  // The API caps page size at 10 regardless of `limit`, so advance by what came back.
  for (let offset = 0; all.length < total; offset = all.length) {
    const res = await get(`${API}/exercises?limit=100&offset=${offset}`);
    if (!res.ok) throw new Error(`Catalog ${res.status}: ${await res.text()}`);
    const body = (await res.json()) as { total: number; data: Exercise[] };
    total = body.total;
    if (!body.data.length) break;
    all.push(...body.data);
    console.log(`Catalog: ${all.length}/${total} (quota left ${quotaRemaining})`);
    await sleep(DELAY_MS);
  }
  const unique = [...new Map(all.map((e) => [e.id, e])).values()];
  writeFileSync(CATALOG, JSON.stringify(unique, null, 2));
  console.log(`Saved ${unique.length} exercises to ${CATALOG}`);
  return unique;
}

async function main() {
  mkdirSync(GIF_DIR, { recursive: true });
  const exercises = await loadCatalog();
  const pending = exercises
    .filter((e) => e.gifUrl && !existsSync(join(GIF_DIR, `${e.id}.gif`)))
    .sort((a, b) => (a.popularityRank ?? 99) - (b.popularityRank ?? 99));
  console.log(`GIFs pending: ${pending.length}`);

  let done = 0;
  for (const ex of pending) {
    if (quotaRemaining <= reserve) {
      console.log(`Stopping: quota left ${quotaRemaining} (reserve ${reserve}).`);
      break;
    }
    const res = await get(ex.gifUrl);
    if (!res.ok) {
      console.log(`  ✗ ${ex.id} ${ex.name}: HTTP ${res.status}`);
      if (res.status === 401 || res.status === 403) break;
      continue;
    }
    writeFileSync(join(GIF_DIR, `${ex.id}.gif`), Buffer.from(await res.arrayBuffer()));
    done++;
    if (done % 25 === 0) console.log(`  ${done} downloaded (quota left ${quotaRemaining})`);
    await sleep(DELAY_MS);
  }
  const have = exercises.filter((e) => existsSync(join(GIF_DIR, `${e.id}.gif`))).length;
  console.log(`\nDone this run: ${done}. Total GIFs on disk: ${have}/${exercises.length}. Quota left: ${quotaRemaining}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
