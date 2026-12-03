import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const tempDir = join(root, ".tmp");
const productUploadDir = join(root, "public", "uploads", "products");
const origin = "http://www.btonnet.com";
const dryRun = process.argv.includes("--dry-run");

function absoluteUrl(value, base = origin) {
  try {
    return new URL(value, base).toString();
  } catch {
    return "";
  }
}

function decodeHtml(value = "") {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(Number.parseInt(code, 16)));
}

function stripTags(html = "") {
  return decodeHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<form[\s\S]*?<\/form>/gi, " ")
      .replace(/<br\s*\/?\s*>/gi, "\n")
      .replace(/<\/p>|<\/div>|<\/tr>|<\/li>|<\/h\d>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function truncate(value, maxLength) {
  if (!value || value.length <= maxLength) return value || null;
  return `${value.slice(0, maxLength).trim()}…`;
}

function sanitizeHtml(html = "") {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<form[\s\S]*?<\/form>/gi, "")
    .replace(/\s(src|href)=(['"])(\/[^'"]*)\2/gi, (_match, attr, quote, url) => ` ${attr}=${quote}${absoluteUrl(url)}${quote}`)
    .trim();
}

function slugify(value, fallback = "item") {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || fallback;
}

function sqlString(value) {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function shellQuote(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`;
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; BaoshanCatalogImporter/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status} ${url}`);
  }
  const buffer = await response.arrayBuffer();
  return new TextDecoder("utf-8").decode(buffer);
}

async function downloadImage(url, filePath) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; BaoshanCatalogImporter/1.0)",
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    },
  });
  if (!response.ok) {
    throw new Error(`Image fetch failed ${response.status} ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(filePath, buffer);
}

function extractCategories(html) {
  const categories = [];
  const seen = new Set();
  const navMatch = html.match(/<ul class="dropdown-menu">([\s\S]*?)<\/ul>/i);
  const source = navMatch?.[1] ?? html;
  const regex = /<a\s+href=['"](\/products\/[^'"/]+\/)['"][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = regex.exec(source))) {
    const url = absoluteUrl(match[1]);
    const name = stripTags(match[2]);
    if (!url || !name || seen.has(url)) continue;
    seen.add(url);
    categories.push({
      id: `bton-cat-${slugify(name)}`,
      name,
      slug: slugify(name),
      description: `${name} products imported from BTON catalog.`,
      source_url: url,
      sort_order: categories.length,
    });
  }
  return categories;
}

function extractProductLinks(html, baseUrl) {
  const links = [];
  const regex = /<a\s+[^>]*href=['"]([^'"]+\.html)['"][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = regex.exec(html))) {
    const url = absoluteUrl(match[1], baseUrl).replace(/#.*$/, "");
    if (!/\/products\/[^/]+\/\d{4}\//.test(new URL(url).pathname)) continue;
    links.push(url);
  }
  return Array.from(new Set(links));
}

function extractPageLinks(html, baseUrl) {
  const links = [];
  const regex = /<a\s+[^>]*href=['"]([^'"]*(?:list_\d+_\d+\.html|\/products\/[^'"]+\/))['"][^>]*>/gi;
  let match;
  while ((match = regex.exec(html))) {
    const url = absoluteUrl(match[1], baseUrl).replace(/#.*$/, "");
    const path = new URL(url).pathname;
    if (path.startsWith("/products/") && !path.match(/\/\d{4}\//)) {
      links.push(url);
    }
  }
  return Array.from(new Set(links));
}

function extractMetaDescription(html) {
  const match = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']\s*\/?\s*>/i);
  return match ? decodeHtml(match[1]).trim() : "";
}

function extractFirst(regex, html) {
  return html.match(regex)?.[1] ?? "";
}

function extractProductDetail(html, sourceUrl, categoriesByPath, fallbackSortOrder) {
  const path = new URL(sourceUrl).pathname;
  const urlId = path.match(/\/(\d+)\.html$/)?.[1] ?? slugify(path, randomUUID());
  const categoryPath = path.match(/^(\/products\/[^/]+\/)/)?.[1] ?? "";
  const category = categoriesByPath.get(categoryPath) ?? null;
  const title = stripTags(extractFirst(/<div class="product-title">[\s\S]*?<h1>([\s\S]*?)<\/h1>/i, html)) ||
    stripTags(extractFirst(/<title>([\s\S]*?)_/i, html)) ||
    `BTON Product ${urlId}`;
  const summary = stripTags(extractFirst(/<div class="well">([\s\S]*?)<\/div>/i, html)) || extractMetaDescription(html) || null;
  const primaryImage = absoluteUrl(extractFirst(/<div class="bigimg">[\s\S]*?<img\s+[^>]*src=['"]([^'"]+)['"]/i, html), sourceUrl) || null;

  const orderRaw = extractFirst(/<div[^>]+id=["']order["'][^>]*>([\s\S]*?)<p\s+style=["'][^"']*margin:20px/i, html) ||
    extractFirst(/<div[^>]+id=["']order["'][^>]*>([\s\S]*?)<div class="alert/i, html);
  const specsRaw = extractFirst(/<div[^>]+id=["']specifications["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/i, html);
  const orderText = stripTags(orderRaw);
  const specsText = stripTags(specsRaw);
  const description = [orderText && `Order Model\n${orderText}`, specsText && `Specifications\n${specsText}`]
    .filter(Boolean)
    .join("\n\n") || summary;

  const imageMatches = Array.from(html.matchAll(/<img\s+[^>]*src=['"]([^'"]+)['"]/gi))
    .map((match) => absoluteUrl(match[1], sourceUrl))
    .filter((url) => /\/uploads\//.test(url) && /\.(?:jpg|jpeg|png|webp|gif)$/i.test(new URL(url).pathname));
  const images = Array.from(new Set([primaryImage, ...imageMatches].filter(Boolean)));

  const specs = {
    "Product Type": category?.name ?? "BTON Product",
    "Source URL": sourceUrl,
  };
  const partNumber = orderText.match(/\b(BT-[A-Z0-9+_.\-/]+)\b/i)?.[1];
  if (partNumber) specs["Part Number"] = partNumber;
  if (summary) specs["Summary"] = truncate(summary, 500);

  return {
    id: `bton-prod-${urlId}`,
    category_id: category?.id ?? null,
    name: title,
    slug: `${slugify(title, "product")}-${urlId}`,
    summary: truncate(summary, 500),
    description: truncate(description, 12000),
    specifications: JSON.stringify(specs),
    image_url: images[0] ?? null,
    source_url: sourceUrl,
    order_model_html: truncate(sanitizeHtml(orderRaw), 12000),
    specifications_html: truncate(sanitizeHtml(specsRaw), 12000),
    is_featured: fallbackSortOrder < 6 ? 1 : 0,
    is_published: 1,
    sort_order: fallbackSortOrder,
    images,
  };
}

async function crawl() {
  const rootUrl = `${origin}/products/`;
  const firstHtml = await fetchText(rootUrl);
  const categories = extractCategories(firstHtml);
  const categoriesByPath = new Map(categories.map((category) => [new URL(category.source_url).pathname, category]));
  const queue = [rootUrl, ...categories.map((category) => category.source_url)];
  const visitedPages = new Set();
  const productUrls = new Set();

  while (queue.length) {
    const pageUrl = queue.shift();
    if (!pageUrl || visitedPages.has(pageUrl)) continue;
    visitedPages.add(pageUrl);
    const html = pageUrl === rootUrl ? firstHtml : await fetchText(pageUrl);
    for (const url of extractProductLinks(html, pageUrl)) productUrls.add(url);
    for (const url of extractPageLinks(html, pageUrl)) {
      if (!visitedPages.has(url) && !queue.includes(url)) queue.push(url);
    }
  }

  const products = [];
  for (const [index, productUrl] of Array.from(productUrls).entries()) {
    const html = await fetchText(productUrl);
    products.push(extractProductDetail(html, productUrl, categoriesByPath, index));
  }

  return { categories, products, visitedPages: visitedPages.size };
}

function buildImportSql(categories, products) {
  const lines = [
    "DELETE FROM bton_product_images;",
    "DELETE FROM bton_products;",
    "DELETE FROM bton_product_categories;",
  ];

  for (const category of categories) {
    lines.push(
      `INSERT INTO bton_product_categories (id, name, slug, description, source_url, sort_order) VALUES (${[
        category.id,
        category.name,
        category.slug,
        category.description,
        category.source_url,
        category.sort_order,
      ].map(sqlString).join(", ")});`
    );
  }

  for (const product of products) {
    lines.push(
      `INSERT INTO bton_products (id, category_id, name, slug, summary, description, specifications, image_url, source_url, order_model_html, specifications_html, is_featured, is_published, sort_order) VALUES (${[
        product.id,
        product.category_id,
        product.name,
        product.slug,
        product.summary,
        product.description,
        product.specifications,
        product.image_url,
        product.source_url,
        product.order_model_html,
        product.specifications_html,
        product.is_featured,
        product.is_published,
        product.sort_order,
      ].map(sqlString).join(", ")});`
    );

    for (const [index, imageUrl] of product.images.entries()) {
      lines.push(
        `INSERT INTO bton_product_images (id, product_id, image_url, alt_text, sort_order) VALUES (${[
          `${product.id}-img-${index}`,
          product.id,
          imageUrl,
          product.name,
          index,
        ].map(sqlString).join(", ")});`
      );
    }
  }

  return lines.join("\n");
}

async function localizeProductImages(products) {
  mkdirSync(productUploadDir, { recursive: true });
  let downloaded = 0;
  let reused = 0;
  let failed = 0;

  for (const product of products) {
    const localizedImages = [];
    for (const [index, imageUrl] of product.images.entries()) {
      const pathname = new URL(imageUrl).pathname;
      const extension = extname(pathname).toLowerCase().match(/^\.jpe?g|\.png|\.webp|\.gif$/)
        ? extname(pathname).toLowerCase()
        : ".jpg";
      const fileName = `${product.id.replace(/[^a-z0-9-]/gi, "-")}-${index}${extension}`;
      const filePath = join(productUploadDir, fileName);
      const publicUrl = `/uploads/products/${fileName}`;

      try {
        if (existsSync(filePath)) {
          reused += 1;
        } else {
          await downloadImage(imageUrl, filePath);
          downloaded += 1;
        }
        localizedImages.push(publicUrl);
      } catch (error) {
        failed += 1;
        console.warn(`Image skipped: ${imageUrl}`, error instanceof Error ? error.message : error);
        localizedImages.push(imageUrl);
      }
    }

    product.images = localizedImages;
    product.image_url = localizedImages[0] ?? product.image_url;
  }

  console.log(`Localized product images: ${downloaded} downloaded, ${reused} reused, ${failed} failed.`);
}

const { categories, products, visitedPages } = await crawl();
const imageCount = products.reduce((total, product) => total + product.images.length, 0);
console.log(`Crawled ${visitedPages} list pages, ${categories.length} categories, ${products.length} products, ${imageCount} images.`);

if (products.length === 0) {
  throw new Error("No products crawled from BTON site.");
}

mkdirSync(tempDir, { recursive: true });

if (dryRun) {
  writeFileSync(join(tempDir, "bton-products.json"), JSON.stringify({ categories, products }, null, 2), "utf8");
  console.log(`Dry run only. Preview saved to ${join(tempDir, "bton-products.json")}`);
} else {
  await localizeProductImages(products);
  writeFileSync(join(tempDir, "bton-products.json"), JSON.stringify({ categories, products }, null, 2), "utf8");
  const sqlPath = join(tempDir, "import-bton-products.sql");
  writeFileSync(sqlPath, buildImportSql(categories, products), "utf8");
  execSync(`npx wrangler d1 execute baoshan_cms --remote --file=${shellQuote(sqlPath)}`, {
    cwd: root,
    stdio: "inherit",
  });
}
