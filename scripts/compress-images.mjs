/**
 * Image optimisation script (run once).
 *
 * - messmate-logo.png      → resize to 256×256, re-compress
 * - share-card.jpg         → compress to <150 KB
 * - welcome/meal-tray.png  → convert to WebP (max 800 px wide)
 */

import sharp from "sharp";
import { renameSync, statSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(__dirname, "../public");

// 1. messmate-logo.png → 256×256
await sharp(path.join(pub, "messmate-logo.png"))
  .resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9, palette: false })
  .toFile(path.join(pub, "messmate-logo.png.tmp"));
renameSync(path.join(pub, "messmate-logo.png.tmp"), path.join(pub, "messmate-logo.png"));
console.log("✓ messmate-logo.png → 256×256");

// 2. share-card.jpg → compressed JPEG <150 KB
await sharp(path.join(pub, "share-card.jpg"))
  .jpeg({ quality: 78, progressive: true, mozjpeg: true })
  .toFile(path.join(pub, "share-card.jpg.tmp"));
renameSync(path.join(pub, "share-card.jpg.tmp"), path.join(pub, "share-card.jpg"));
console.log("✓ share-card.jpg compressed");

// 3. welcome/meal-tray.png → WebP (max 800 px wide for display use)
await sharp(path.join(pub, "welcome", "meal-tray.png"))
  .resize(800, null, { withoutEnlargement: true })
  .webp({ quality: 80 })
  .toFile(path.join(pub, "welcome", "meal-tray.webp"));
console.log("✓ welcome/meal-tray.webp created");

// Print final sizes
const files = ["messmate-logo.png", "share-card.jpg", "welcome/meal-tray.webp"];
for (const f of files) {
  const size = statSync(path.join(pub, f)).size;
  console.log(`   ${f}: ${(size / 1024).toFixed(1)} KB`);
}
