/**
 * Makes copies of the unmarked exercise videos with the app's name on them.
 * Reads the originals, never changes them; finished files are skipped.
 *
 *   node scripts/watermark-exercise-videos.mjs [how many]
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const SRC = "تمارين fitxnet";
const OUT = "تمارين - علامة HERCULES";
const TEXT = "HERCULES";
const FONT = "C\\:/Windows/Fonts/arialbd.ttf";

const jobs = fs.readdirSync(SRC, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(gif|mp4)$/i.test(f.name) && !f.parentPath.includes("تمارين فيت جديده"))
  .map((f) => path.join(f.parentPath, f.name))
  .map((src) => ({ src, out: path.join(OUT, path.relative(SRC, src)).replace(/\.[^.]+$/, ".mp4") }));
const step = process.argv[2] ? Math.max(1, Math.floor(jobs.length / Number(process.argv[2]))) : 1;
const todo = jobs.filter((_, i) => i % step === 0).filter((j) => !fs.existsSync(j.out));

const filter = [
  "scale=640:360:force_original_aspect_ratio=decrease:flags=lanczos",
  "scale=trunc(iw/2)*2:trunc(ih/2)*2",
  // Centred and see-through, like the mark it replaces; the outline keeps it readable on white.
  `drawtext=fontfile='${FONT}':text='${TEXT}':fontsize=h*0.115:fontcolor=white@0.42:borderw=1.5:bordercolor=black@0.28:x=(w-text_w)/2:y=(h-text_h)/2`,
  "format=yuv420p",
].join(",");

let done = 0, failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let j; (j = todo.shift()); ) {
    fs.mkdirSync(path.dirname(j.out), { recursive: true });
    const tmp = `${j.out}.part.mp4`;
    try {
      await run("ffmpeg", ["-v", "error", "-y", "-i", j.src, "-an", "-vf", filter, "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-threads", "2", "-movflags", "+faststart", tmp]);
      fs.renameSync(tmp, j.out);
      done++;
    } catch (e) {
      failed++;
      fs.rmSync(tmp, { force: true });
      console.error("failed:", j.src, String(e.message).slice(0, 200));
    }
  }
}));
console.log(`made ${done}, failed ${failed}, total in folder ${fs.readdirSync(OUT, { recursive: true }).filter((f) => String(f).endsWith(".mp4")).length} of ${jobs.length}`);
