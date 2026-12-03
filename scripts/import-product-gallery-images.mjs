import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const sourceRoot = process.env.PRODUCT_IMAGE_SOURCE_DIR;
const apply = process.argv.includes("--apply");
const maxExtraImages = Number(process.env.PRODUCT_IMAGE_MAX_EXTRAS ?? 3);
const imageExts = new Set([".jpg", ".jpeg", ".png", ".webp", ".bmp"]);
const outputDir = join(root, "public", "uploads", "products");
const sqlOutputPath = join(root, "data", "product-images-import.sql");
const sqlExecutePath = join("data", "product-images-import.sql");
const data = JSON.parse(await import("node:fs/promises").then((fs) => fs.readFile(join(root, "data", "public-data.json"), "utf8")));

if (!sourceRoot || !existsSync(sourceRoot)) {
  throw new Error("Set PRODUCT_IMAGE_SOURCE_DIR to the product image folder, for example: D:\\\\工作\\\\0BTON - 副本");
}

const GREEN = "\u7eff";
const WHITE = "\u767d";
const RED = "\u7ea2";
const PULL = "\u62c9";
const COPPER = "\u94dc";
const ELECTRICAL = "\u7535\u53e3";

function normalizeName(value) {
  return String(value)
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/[^a-z0-9]+/g, "");
}

function stripEnglishColor(value) {
  return String(value).replace(/Pull Ring Green|Green|White|Red/gi, "").trim();
}

function walkDirectories(directory, output = []) {
  let entries = [];
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return output;
  }

  output.push({ path: directory, name: basename(directory) });
  for (const entry of entries) {
    if (entry.isDirectory()) walkDirectories(join(directory, entry.name), output);
  }
  return output;
}

function collectImages(directory) {
  const images = [];
  function walk(current) {
    let entries = [];
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const filePath = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(filePath);
      } else if (imageExts.has(extname(entry.name).toLowerCase())) {
        images.push(filePath);
      }
    }
  }
  walk(directory);
  return images.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
}

function hasExpectedColor(directory, productName) {
  const product = productName.toLowerCase();
  const directoryText = `${directory.path} ${directory.name}`.toLowerCase();

  if (product.includes("green")) return directoryText.includes(GREEN) || directoryText.includes("green");
  if (product.includes("white")) return directoryText.includes(WHITE) || directoryText.includes("white");
  if (product.includes("red")) return directoryText.includes(RED) || directoryText.includes("red");

  return !directoryText.includes(GREEN) && !directoryText.includes(WHITE) && !directoryText.includes(RED);
}

function scoreMatch(product, directory) {
  const productName = product.name;
  const productNorm = normalizeName(productName);
  const productWithoutColorNorm = normalizeName(stripEnglishColor(productName));
  const directoryNorm = normalizeName(directory.name);
  const directoryText = `${directory.path} ${directory.name}`.toLowerCase();

  if (productName.includes("Copper") && !directory.path.includes(COPPER) && !directory.path.includes(ELECTRICAL) && !directoryText.includes("copper")) {
    return -999;
  }

  let score = 0;
  if (directoryNorm === productNorm) score += 1000;
  if (directoryNorm === productWithoutColorNorm) score += 800;
  if (productNorm && directoryNorm && (directoryNorm.includes(productNorm) || productNorm.includes(directoryNorm))) score += 200;
  if (
    productWithoutColorNorm &&
    directoryNorm &&
    (directoryNorm.includes(productWithoutColorNorm) || productWithoutColorNorm.includes(directoryNorm))
  ) {
    score += 120;
  }

  score += hasExpectedColor(directory, productName) ? 50 : -200;

  if (productName.toLowerCase().includes("pull") && (directory.path.includes(PULL) || directory.name.includes(PULL))) score += 80;
  if (productName.includes("Copper")) score += 500;
  if (/^10G Copper/.test(productName) && normalizeName(directory.name) === "10g") score += 500;
  if (/^1G Copper/.test(productName) && normalizeName(directory.name) === "1g") score += 500;

  const rate = product.specifications?.["Data Rate"];
  if (rate && normalizeName(directory.path).includes(normalizeName(rate))) score += 20;

  return score;
}

function findBestDirectory(product, directories) {
  return directories
    .map((directory) => ({ directory, score: scoreMatch(product, directory) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.directory.path.length - b.directory.path.length)[0] ?? null;
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function stableImageId(productId, index) {
  return `pimg_${productId.replace(/[^a-z0-9]/gi, "").slice(-12)}_${index + 1}`;
}

async function writeCompressedImage(sourcePath, outputName) {
  const outputPath = join(outputDir, outputName);
  await sharp(sourcePath)
    .rotate()
    .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(outputPath);
  return outputPath;
}

mkdirSync(outputDir, { recursive: true });

const sourceDirectories = walkDirectories(sourceRoot)
  .map((directory) => ({ ...directory, images: collectImages(directory.path) }))
  .filter((directory) => directory.images.length > 0);

const plan = [];
const unmatched = [];

for (const product of data.products) {
  const match = findBestDirectory(product, sourceDirectories);
  if (!match || match.score < 700 || match.directory.images.length < 2) {
    unmatched.push({ product, match });
    continue;
  }

  const extraImages = match.directory.images.slice(1, maxExtraImages + 1);
  if (extraImages.length === 0) {
    unmatched.push({ product, match });
    continue;
  }

  plan.push({ product, directory: match.directory, score: match.score, extraImages });
}

console.log(`Matched ${plan.length} / ${data.products.length} products.`);
console.log(`Unmatched ${unmatched.length} products.`);
if (unmatched.length > 0) {
  console.log("Unmatched products:");
  for (const item of unmatched) {
    console.log(`- ${item.product.name}${item.match ? ` (best score ${item.match.score}, ${item.match.directory.path})` : ""}`);
  }
}

const largeMatches = plan.filter((item) => item.directory.images.length > 30);
if (largeMatches.length > 0) {
  console.log("Large source directories selected:");
  for (const item of largeMatches) {
    console.log(`- ${item.product.name}: ${item.directory.path} (${item.directory.images.length} images, score ${item.score})`);
  }
}

if (!apply) {
  console.log("Dry run only. Re-run with --apply to write images and SQL.");
  process.exit(0);
}

const sql = ["PRAGMA foreign_keys = ON;"];
let writtenImages = 0;

for (const item of plan) {
  const rows = [];
  sql.push(`DELETE FROM product_images WHERE product_id = ${sqlString(item.product.id)};`);

  for (const [index, sourcePath] of item.extraImages.entries()) {
    const outputName = `${item.product.slug}-gallery-${index + 1}.webp`;
    await writeCompressedImage(sourcePath, outputName);
    const imageUrl = `/uploads/products/${outputName}`;
    rows.push(
      `(${sqlString(stableImageId(item.product.id, index))}, ${sqlString(item.product.id)}, ${sqlString(imageUrl)}, ${sqlString(`${item.product.name} image ${index + 2}`)}, ${index})`
    );
    writtenImages += 1;
  }

  if (rows.length > 0) {
    sql.push("INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order) VALUES");
    sql.push(`${rows.join(",\n")};`);
  }
}

writeFileSync(sqlOutputPath, `${sql.join("\n")}\n`, "utf8");
console.log(`Wrote ${writtenImages} compressed gallery images.`);
console.log(`Wrote SQL file: ${sqlOutputPath}`);

if (process.argv.includes("--execute-remote")) {
  execFileSync("npx", ["wrangler", "d1", "execute", "baoshan_cms", "--remote", "--file", sqlExecutePath], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}
