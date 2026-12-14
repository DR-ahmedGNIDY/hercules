/**
 * Regenerates every Android launcher icon and splash image from
 * mobile/assets/logo.png, keeping each existing file's pixel size.
 *
 *   npx tsx scripts/build-android-icons.mts
 */
import sharp from "sharp";
import { readdir, rename } from "node:fs/promises";
import { resolve } from "node:path";

const BG = "#050505";
const logo = resolve(process.cwd(), "mobile/assets/logo.png");
const res = resolve(process.cwd(), "mobile/android/app/src/main/res");

const sized = (n: number) => sharp(logo).resize(n, n).toBuffer();

for (const dir of await readdir(res)) {
  if (!dir.startsWith("mipmap-") && !dir.startsWith("drawable")) continue;
  for (const name of await readdir(resolve(res, dir))) {
    if (!name.endsWith(".png")) continue;
    const file = resolve(res, dir, name);
    const { width: w = 0, height: h = 0 } = await sharp(file).metadata();
    const s = Math.min(w, h);
    const canvas = (bg: sharp.Color) => sharp({ create: { width: w, height: h, channels: 4, background: bg } });
    let img: sharp.Sharp;
    if (name === "splash.png") {
      img = canvas(BG).composite([{ input: await sized(Math.round(s * 0.45)), gravity: "centre" }]);
    } else if (name === "ic_launcher_foreground.png") {
      // Adaptive icon: keep the glyph inside the 66% safe zone.
      img = canvas({ r: 0, g: 0, b: 0, alpha: 0 }).composite([{ input: await sized(Math.round(s * 0.62)), gravity: "centre" }]);
    } else if (name === "ic_launcher_background.png") {
      img = canvas(BG);
    } else if (name === "ic_launcher_round.png") {
      const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><circle cx="${w / 2}" cy="${h / 2}" r="${s / 2}" fill="#fff"/></svg>`);
      const base = await canvas(BG).composite([{ input: await sized(Math.round(s * 0.9)), gravity: "centre" }]).png().toBuffer();
      img = sharp(base).composite([{ input: mask, blend: "dest-in" }]);
    } else {
      img = sharp(logo).resize(w, h);
    }
    await img.png().toFile(file + ".tmp");
    await rename(file + ".tmp", file);
    console.log(`  ${dir}/${name} ${w}x${h}`);
  }
}
