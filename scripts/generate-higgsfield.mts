/**
 * Generates exercise demo videos with the Higgsfield CLI (already logged in via
 * `higgsfield auth login`; no API key needed). Resumable: skips any exercise
 * whose data/higgsfield/videos/<id>.mp4 already exists.
 *
 *   npx tsx scripts/generate-higgsfield.mts            # pilot: 5 exercises
 *   npx tsx scripts/generate-higgsfield.mts --dry-run  # show plan + cost, spend nothing
 *   npx tsx scripts/generate-higgsfield.mts --all --limit 20
 *   npx tsx scripts/generate-higgsfield.mts --model seedance_2_5
 *
 * Run scripts/higgsfield-prompts.mts first. The coach must review every video
 * for correct form before it is used in the app.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import type { HiggsfieldPrompt } from "./higgsfield-prompts.mts";

const ROOT = process.cwd();
const DIR = path.join(ROOT, "data", "higgsfield");
const VIDEOS = path.join(DIR, "videos");
const LOG = path.join(DIR, "generate.log.jsonl");

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : d;
};

const MODEL = opt("model", "kling3_0_turbo");
const DURATION = opt("duration", "5");
const RESOLUTION = opt("resolution", "720p");
const ASPECT = opt("aspect", "1:1");
const LIMIT = Number(opt("limit", "0")) || Infinity;
const DRY = flag("dry-run");

// Pilot: first match by name for each of these.
const PILOT: RegExp[] = [/^(barbell )?(full )?squat$/i, /^barbell bench press$/i, /^barbell deadlift$/i, /lat pull ?down/i, /lunge/i];

const CLI =
  process.env.HIGGSFIELD_CLI ??
  (process.platform === "win32"
    ? path.join(process.env.APPDATA ?? "", "npm-global", "higgsfield.cmd")
    : "higgsfield");

function cli(cliArgs: string[], input?: string): string {
  // Prompt goes through stdin so no user text is ever shell-quoted.
  const r = spawnSync(CLI, cliArgs, { input, encoding: "utf8", shell: process.platform === "win32", timeout: 20 * 60_000 });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || `exit ${r.status}`).trim());
  return r.stdout.trim();
}

function pickJobs(all: HiggsfieldPrompt[]): HiggsfieldPrompt[] {
  const ids = opt("id", "");
  if (ids) return ids.split(",").map((id) => all.find((p) => p.id === id.trim())).filter((p): p is HiggsfieldPrompt => !!p);
  if (flag("all")) return all;
  return PILOT.map((re) => all.find((p) => re.test(p.name))).filter((p): p is HiggsfieldPrompt => !!p);
}

async function main() {
  const promptsFile = path.join(DIR, "prompts.json");
  if (!existsSync(promptsFile)) throw new Error("Run scripts/higgsfield-prompts.mts first");
  const all: HiggsfieldPrompt[] = JSON.parse(readFileSync(promptsFile, "utf8"));
  mkdirSync(VIDEOS, { recursive: true });

  const jobs = pickJobs(all)
    .filter((p) => !existsSync(path.join(VIDEOS, `${p.id}.mp4`)))
    .slice(0, LIMIT);
  if (!jobs.length) return console.log("Nothing to do — all selected videos exist.");

  const params = ["--duration", DURATION, "--resolution", RESOLUTION, "--aspect_ratio", ASPECT];
  const unit = cli(["generate", "cost", MODEL, "--prompt", "cost-check" /* one token: shell:true splits spaces */, ...params]);
  console.log(`${jobs.length} video(s) with ${MODEL}, ${unit} each.`);
  console.log(cli(["account", "status"]));
  for (const j of jobs) console.log(`  #${j.popularityRank ?? "-"} ${j.id} ${j.name}`);
  if (DRY) return;

  for (const j of jobs) {
    const out = path.join(VIDEOS, `${j.id}.mp4`);
    try {
      process.stdout.write(`→ ${j.id} ${j.name} … `);
      const url = cli(["generate", "create", MODEL, ...params, "--wait", "--wait-timeout", "15m"], j.prompt)
        .split(/\s+/)
        .find((s) => /^https?:\/\/\S+\.mp4/.test(s));
      if (!url) throw new Error("No video URL in CLI output");
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Download failed: ${res.status}`);
      writeFileSync(out, Buffer.from(await res.arrayBuffer()));
      appendFileSync(LOG, JSON.stringify({ id: j.id, name: j.name, model: MODEL, url, at: new Date().toISOString() }) + "\n");
      console.log("saved");
    } catch (e) {
      console.log(`FAILED: ${(e as Error).message}`);
      appendFileSync(LOG, JSON.stringify({ id: j.id, error: (e as Error).message, at: new Date().toISOString() }) + "\n");
    }
  }
  console.log(cli(["account", "status"]));
  console.log("Reminder: the coach must review every video for correct form before use.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
