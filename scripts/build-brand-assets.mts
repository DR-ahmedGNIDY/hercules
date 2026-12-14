/**
 * Builds every brand image from the source files in `_assets-hercules/`:
 *   - panar.png            → hero banner (landing hero, login panel, share image, avatar)
 *   - logo.jpg             → round logo badge (app icons, favicon, header logo)
 *   - coach/*.jpeg         → coach photo gallery (sideways auto-scrolling strip)
 *   - transformations/N.*  → client transformations, kept in numeric order 1, 2, 3 …
 *
 * Re-run after replacing or adding any source:
 *
 *   npx tsx scripts/build-brand-assets.mts
 */
import sharp from "sharp";
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const root = process.cwd();
const A = resolve(root, "_assets-hercules");
const bannerSrc = resolve(A, "panar.png");
const logoSrc = resolve(A, "logo.jpg");
const brandDir = resolve(root, "public/brand");
await mkdir(brandDir, { recursive: true });

const BLACK = "#0A0A0A";
const ACCENT = "#FFD400";
const IMG = new Set([".jpg", ".jpeg", ".png", ".webp"]);

async function report(file: string) {
  const s = await stat(file);
  const rel = file.slice(root.length).split(sep).join("/");
  console.log(`  ${rel.padEnd(44)} ${(s.size / 1024).toFixed(0)} KB`);
}

// ---- Hero banner ------------------------------------------------------------
const meta = await sharp(bannerSrc).rotate().metadata();
const W = meta.width!;
const H = meta.height!;
console.log(`banner source: ${W}x${H}`);

// Full banner, aspect kept: the hero frame crops it with object-cover/object-top.
const portrait = resolve(brandDir, "hercules.webp");
await sharp(bannerSrc).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 84 }).toFile(portrait);
await report(portrait);

// Face crop for avatars / small circles (face sits in the upper-middle of the banner).
const avatar = resolve(brandDir, "hercules-avatar.webp");
const side = Math.round(W * 0.5);
await sharp(bannerSrc)
  .rotate()
  .extract({ left: Math.round((W - side) / 2), top: Math.round(H * 0.17), width: side, height: side })
  .resize(320, 320)
  .webp({ quality: 84 })
  .toFile(avatar);
await report(avatar);

// ---- Logo badge -------------------------------------------------------------
/** Square logo on its own black background (PWA icons, push notifications). */
async function squareLogo(file: string, size: number, scale = 1) {
  const inner = Math.round(size * scale);
  const logo = await sharp(logoSrc).resize(inner, inner).toBuffer();
  const out = resolve(root, file);
  await sharp({ create: { width: size, height: size, channels: 3, background: "#000000" } })
    .composite([{ input: logo, gravity: "centre" }])
    .png({ compressionLevel: 9, palette: size <= 192 })
    .toFile(out);
  await report(out);
}

/** Logo cut to its circle with transparent corners, so it sits on any background. */
async function roundLogo(file: string, size: number, format: "png" | "webp" = "png") {
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  const out = resolve(root, file);
  const img = sharp(logoSrc).resize(size, size).composite([{ input: mask, blend: "dest-in" }]);
  await (format === "webp" ? img.webp({ quality: 88 }) : img.png({ compressionLevel: 9 })).toFile(out);
  await report(out);
}

await roundLogo("public/brand/logo.webp", 256, "webp"); // header / sidebar / auth
await roundLogo("public/favicon.png", 128);
await roundLogo("src/app/icon.png", 256);
await squareLogo("public/logo.png", 512); // push notification icon
await squareLogo("public/icon-192.png", 192);
await squareLogo("public/icon-512.png", 512);
await squareLogo("public/icon-maskable-512.png", 512, 0.8); // glyph inside the maskable safe zone
await squareLogo("src/app/apple-icon.png", 180);

// ---- Open Graph share image (1200x630) --------------------------------------
const og = resolve(brandDir, "og.jpg");
const photo = await sharp(bannerSrc).rotate().resize(630, 630, { fit: "cover", position: "north" }).toBuffer();
const overlay = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" x2="1">
      <stop offset="0.5" stop-color="${BLACK}" stop-opacity="0"/>
      <stop offset="1" stop-color="${BLACK}" stop-opacity="1"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="630" height="630" fill="url(#g)"/>
  <text x="650" y="290" font-family="'Segoe UI', Arial, sans-serif" font-weight="800" font-size="84" fill="#FFFFFF" letter-spacing="-1">HERCULES</text>
  <text x="653" y="345" font-family="'Segoe UI', Arial, sans-serif" font-weight="700" font-size="32" fill="${ACCENT}">Coach Mahmoud Mostafa</text>
  <text x="653" y="392" font-family="'Segoe UI', Arial, sans-serif" font-weight="500" font-size="26" fill="#A1A1A6">Personal Training · Online Coaching</text>
</svg>`);
await sharp({ create: { width: 1200, height: 630, channels: 3, background: BLACK } })
  .composite([{ input: photo, left: 0, top: 0 }, { input: overlay, left: 0, top: 0 }])
  .jpeg({ quality: 86 })
  .toFile(og);
await report(og);

// ---- Gallery: coach photos, client transformations --------------------------
const coachDir = resolve(brandDir, "coach");
const tDir = resolve(brandDir, "transformations");
await rm(coachDir, { recursive: true, force: true });
await rm(tDir, { recursive: true, force: true });
await rm(resolve(brandDir, "swimmers"), { recursive: true, force: true });
await mkdir(coachDir, { recursive: true });
await mkdir(tDir, { recursive: true });

const images = async (dir: string) =>
  (await readdir(dir)).filter((f) => IMG.has(extname(f).toLowerCase())).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

const coachFiles = await images(resolve(A, "coach"));
for (const [i, f] of coachFiles.entries()) {
  const out = resolve(coachDir, `coach-${i + 1}.webp`);
  await sharp(resolve(A, "coach", f)).rotate().resize(600, 900, { fit: "cover", position: "attention" }).webp({ quality: 82 }).toFile(out);
  await report(out);
}

// Transformations are numbered 1…N by the trainer; keep that exact order and show each photo whole.
const tFiles = await images(resolve(A, "transformations"));
for (const f of tFiles) {
  const n = Number.parseInt(f, 10);
  if (!Number.isFinite(n)) continue;
  const out = resolve(tDir, `t-${n}.webp`);
  // No padding: the cards crop with object-cover and the full-size view letterboxes itself.
  await sharp(resolve(A, "transformations", f)).rotate().resize(900, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toFile(out);
  await report(out);
}

console.log(`\ncoach photos: ${coachFiles.length}, transformations: ${tFiles.length}`);
console.log("→ update GALLERY counts in src/config/site-content.ts if they changed.");
