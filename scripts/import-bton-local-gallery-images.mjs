import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const sourceRoot = process.env.PRODUCT_IMAGE_SOURCE_DIR;
const apply = process.argv.includes("--apply");
const executeRemote = process.argv.includes("--execute-remote");
const maxImages = Number(process.env.BTON_LOCAL_IMAGE_MAX ?? 4);
const imageExts = new Set([".jpg", ".jpeg", ".png", ".webp", ".bmp"]);
const outputDir = join(root, "public", "uploads", "products");
const sqlOutputPath = join(root, "data", "bton-local-gallery-import.sql");
const sqlExecutePath = join("data", "bton-local-gallery-import.sql");
const data = JSON.parse(await readFile(join(root, "data", "public-data.json"), "utf8"));

if (!sourceRoot || !existsSync(sourceRoot)) {
  throw new Error("Set PRODUCT_IMAGE_SOURCE_DIR to the product image folder, for example: D:\\工作\\0BTON - 副本");
}

function normalizeName(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "");
}

function productAliases(productName) {
  const name = productName.replace(/\s+/g, " ").trim();
  const aliases = new Set([name]);
  aliases.add(name.replace(/SFP\+/gi, "10G"));
  aliases.add(name.replace(/SFP\+/gi, "SFP plus"));
  aliases.add(name.replace(/^1\.25\s+/i, "1.25G "));
  aliases.add(name.replace(/\bQSFP28\b/gi, "100G"));
  aliases.add(name.replace(/40G QSFP\+/gi, "40G"));
  aliases.add(name.replace(/\s+/g, ""));
  return Array.from(aliases)
    .map(normalizeName)
    .filter((alias) => alias.length >= 3);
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

function scoreMatch(product, directory) {
  const aliases = productAliases(product.name);
  const directoryNorm = normalizeName(directory.name);
  const pathNorm = normalizeName(directory.path);
  const productNorm = normalizeName(product.name);
  const categoryNorm = normalizeName(product.category_ref_name ?? "");
  let score = 0;

  for (const alias of aliases) {
    if (directoryNorm && directoryNorm === alias) score = Math.max(score, 1000);
    if (pathNorm.endsWith(alias)) score = Math.max(score, 940);
    if (directoryNorm && directoryNorm.includes(alias)) score = Math.max(score, 880);
    if (pathNorm.includes(alias)) score = Math.max(score, 820);
  }

  const compact = productNorm.replace(/transceiver|converter|fiber|video|channel|ports?|and/g, "");
  if (compact.length >= 5 && pathNorm.includes(compact)) score = Math.max(score, 760);

  if (categoryNorm && pathNorm.includes(categoryNorm.slice(0, Math.min(8, categoryNorm.length)))) score += 80;
  if (/bidi/i.test(product.name) && !/bidi/i.test(directory.path)) score -= 180;
  if (/cwdm/i.test(product.name) && !/cwdm/i.test(directory.path)) score -= 180;
  if (/dwdm/i.test(product.name) && !/dwdm/i.test(directory.path)) score -= 180;
  if (/copper/i.test(product.name) && !/copper|铜|电口/i.test(directory.path)) score -= 250;
  if (/single fiber/i.test(product.name) && !/single|单纤/i.test(directory.path)) score -= 120;
  if (/dual fiber/i.test(product.name) && !/dual|双纤/i.test(directory.path)) score -= 120;

  return score;
}

function findBestDirectory(product, directories) {
  return directories
    .map((directory) => ({ directory, score: scoreMatch(product, directory) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.directory.path.length - b.directory.path.length)[0] ?? null;
}

function sqlString(value) {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function shellQuote(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`;
}

async function writeCompressedImage(sourcePath, outputName) {
  const outputPath = join(outputDir, outputName);
  await sharp(sourcePath)
    .rotate()
    .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 })
    .toFile(outputPath);
  return outputPath;
}

mkdirSync(outputDir, { recursive: true });

const sourceDirectories = walkDirectories(sourceRoot)
  .map((directory) => ({ ...directory, images: collectImages(directory.path) }))
  .filter((directory) => directory.images.length > 0);

const products = data.products.filter((product) => product.id.startsWith("bton-prod-"));
const plan = [];
const unmatched = [];

for (const product of products) {
  const match = findBestDirectory(product, sourceDirectories);
  if (!match || match.score < 820 || match.directory.images.length < 1) {
    unmatched.push({ product, match });
    continue;
  }
  plan.push({ product, directory: match.directory, score: match.score, images: match.directory.images.slice(0, maxImages) });
}

console.log(`Matched ${plan.length} / ${products.length} BTON products.`);
console.log(`Unmatched ${unmatched.length} products.`);
for (const item of plan.slice(0, 80)) {
  console.log(`+ ${item.product.name} <= ${item.directory.path} (${item.images.length} images, score ${item.score})`);
}
if (unmatched.length > 0) {
  console.log("Unmatched products:");
  for (const item of unmatched) {
    console.log(`- ${item.product.name}${item.match ? ` (best score ${item.match.score}, ${item.match.directory.path})` : ""}`);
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
  const imageUrls = [];
  for (const [index, sourcePath] of item.images.entries()) {
    const outputName = `${item.product.slug}-local-${index + 1}.webp`;
    await writeCompressedImage(sourcePath, outputName);
    const imageUrl = `/uploads/products/${outputName}`;
    imageUrls.push(imageUrl);
    rows.push(
      `(${sqlString(`${item.product.id}-local-${index + 1}`)}, ${sqlString(item.product.id)}, ${sqlString(imageUrl)}, ${sqlString(`${item.product.name} image ${index + 1}`)}, ${index})`
    );
    writtenImages += 1;
  }

  if (imageUrls.length > 0) {
    sql.push(`UPDATE bton_products SET image_url = ${sqlString(imageUrls[0])} WHERE id = ${sqlString(item.product.id)};`);
    sql.push(`DELETE FROM bton_product_images WHERE product_id = ${sqlString(item.product.id)};`);
    sql.push("INSERT INTO bton_product_images (id, product_id, image_url, alt_text, sort_order) VALUES");
    sql.push(`${rows.join(",\n")};`);
  }
}

writeFileSync(sqlOutputPath, `${sql.join("\n")}\n`, "utf8");
console.log(`Wrote ${writtenImages} compressed local images.`);
console.log(`Wrote SQL file: ${sqlOutputPath}`);

if (executeRemote) {
  execSync(`npx wrangler d1 execute baoshan_cms --remote --file=${shellQuote(sqlExecutePath)}`, {
    cwd: root,
    stdio: "inherit",
  });
}
