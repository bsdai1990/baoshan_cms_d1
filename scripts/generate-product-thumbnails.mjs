import { mkdir, readdir, stat } from "node:fs/promises";
import { extname, join, parse } from "node:path";
import sharp from "sharp";

const sourceDir = join(process.cwd(), "public", "uploads", "products");
const outputDir = join(sourceDir, "thumbs");
const supported = new Set([".jpg", ".jpeg", ".png", ".webp"]);

await mkdir(outputDir, { recursive: true });

const entries = await readdir(sourceDir);
let generated = 0;
let skipped = 0;

for (const entry of entries) {
  const sourcePath = join(sourceDir, entry);
  const info = await stat(sourcePath);
  if (!info.isFile()) continue;

  const ext = extname(entry).toLowerCase();
  if (!supported.has(ext)) continue;

  const { name } = parse(entry);
  const outputPath = join(outputDir, `${name}.webp`);

  try {
    await sharp(sourcePath)
      .rotate()
      .resize(600, 600, {
        fit: "contain",
        background: { r: 255, g: 255, b: 255, alpha: 1 },
        withoutEnlargement: true,
      })
      .flatten({ background: "#ffffff" })
      .webp({ quality: 78, effort: 5 })
      .toFile(outputPath);
    generated += 1;
  } catch (error) {
    skipped += 1;
    console.warn(`Skipped ${entry}:`, error instanceof Error ? error.message : error);
  }
}

console.log(`Generated ${generated} product thumbnails in ${outputDir}${skipped ? `, skipped ${skipped}` : ""}.`);
