import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const baseUrl = "http://www.btonnet.com";
const outputDir = join(root, "public", "uploads", "news");
const sqlOutputPath = join(root, "data", "bton-news-import.sql");
const sqlExecutePath = join("data", "bton-news-import.sql");
const executeRemote = process.argv.includes("--execute-remote");
const maxArticles = Number(process.env.BTON_NEWS_LIMIT ?? 9);

const listUrls = [
  "/news/",
  "/news/list_2_2.html",
  "/news/list_2_3.html",
];

function htmlDecode(value) {
  return String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&deg;/g, "°");
}

function stripTags(value) {
  return htmlDecode(String(value ?? "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return new URL(pathOrUrl, baseUrl).toString();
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
      "user-agent": "Mozilla/5.0 (compatible; BaoshanCMSImporter/1.0)",
    },
  });
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  return response.text();
}

function parseListItems(html) {
  const items = [];
  const seen = new Set();
  const blockPattern = /<li\b[^>]*class=["'][^"']*media[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi;

  for (const match of html.matchAll(blockPattern)) {
    const block = match[1];
    const link = block.match(/href=["'](\/news\/(\d+)\.html)["']/i);
    const image = block.match(/<img[^>]+src=["']([^"']+)["'][^>]*alt=["']([^"']*)["']/i);
    const heading = block.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i);
    const paragraphs = Array.from(block.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)).map((item) => item[1]);
    const date = paragraphs.map(stripTags).find((value) => /^\d{4}-\d{2}-\d{2}$/.test(value)) ?? null;
    const summaryHtml = paragraphs.find((value) => !/^\s*\d{4}-\d{2}-\d{2}\s*$/.test(stripTags(value))) ?? "";
    if (!link) continue;
    const [, href, sourceId] = link;
    if (seen.has(sourceId)) continue;
    seen.add(sourceId);
    const title = stripTags(heading?.[1]) || htmlDecode(image?.[2] ?? "").trim();
    if (!title) continue;
    items.push({
      sourceId,
      href,
      url: absoluteUrl(href),
      title,
      listImageUrl: absoluteUrl(image?.[1] ?? null),
      publishedAt: date ? `${date} 00:00:00` : null,
      listSummary: stripTags(summaryHtml),
    });
  }

  if (items.length > 0) return items;

  const fallbackPattern = /href=["'](\/news\/(\d+)\.html)["'][\s\S]{0,500}?alt=["']([^"']+)["']/gi;
  for (const match of html.matchAll(fallbackPattern)) {
    const [, href, sourceId, title] = match;
    if (seen.has(sourceId)) continue;
    seen.add(sourceId);
    items.push({
      sourceId,
      href,
      url: absoluteUrl(href),
      title: htmlDecode(title).trim(),
      listImageUrl: null,
      publishedAt: null,
      listSummary: "",
    });
  }
  return items;
}

function extractTitle(html, fallback) {
  const h1 = html.match(/<h1>\s*([\s\S]*?)(?:<span|<div|<\/h1>)/i)?.[1];
  return stripTags(h1) || fallback;
}

function extractMetaDescription(html) {
  const meta = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1];
  return stripTags(meta);
}

function extractContentHtml(html) {
  return html.match(/<hr>\s*<div class=["']{0,1}["']{0,1}>\s*([\s\S]*?)\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<div class=["']clearfix["']/i)?.[1]
    ?? html.match(/<div class=["']{0,1}["']{0,1}>\s*([\s\S]*?)\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<div class=["']clearfix["']/i)?.[1]
    ?? "";
}

function htmlToContent(html) {
  let text = String(html ?? "")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
    .replace(/<\/(div|p|h\d|li)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ");

  text = htmlDecode(text)
    .replace(/\*\*\s*\*\*/g, "**\n\n**")
    .replace(/([^\n])\s*(\*\*[^*]+:\*\*)/g, "$1\n\n$2")
    .replace(/(\*\*[^*]+:\*\*)\s*/g, "$1 ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line && line !== " ")
    .join("\n\n")
    .replace(/[ \t]+\*\*/g, "**");

  return text;
}

function extractFirstImage(html) {
  const src = html.match(/<img\b[^>]*src=["']([^"']+)["']/i)?.[1];
  return absoluteUrl(src);
}

async function localizeImage(imageUrl, slug) {
  if (!imageUrl) return null;
  try {
    const response = await fetch(imageUrl, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; BaoshanCMSImporter/1.0)" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const input = Buffer.from(await response.arrayBuffer());
    const outputName = `${slug}.webp`;
    const outputPath = join(outputDir, outputName);
    await sharp(input)
      .rotate()
      .resize(1200, 675, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 84, effort: 5 })
      .toFile(outputPath);
    return `/uploads/news/${outputName}`;
  } catch (error) {
    console.warn(`Image localization failed for ${imageUrl}: ${error.message}`);
    return null;
  }
}

mkdirSync(outputDir, { recursive: true });

const listItems = [];
const seenIds = new Set();
for (const path of listUrls) {
  const html = await fetchText(absoluteUrl(path));
  for (const item of parseListItems(html)) {
    if (seenIds.has(item.sourceId)) continue;
    seenIds.add(item.sourceId);
    listItems.push(item);
  }
}

const articles = [];
for (const item of listItems.slice(0, maxArticles)) {
  const detailHtml = await fetchText(item.url);
  const title = extractTitle(detailHtml, item.title);
  const slug = `${slugify(title)}-${item.sourceId}`;
  const contentHtml = extractContentHtml(detailHtml);
  const detailImageUrl = extractFirstImage(contentHtml);
  const coverImageUrl = await localizeImage(detailImageUrl ?? item.listImageUrl, `bton-news-${item.sourceId}`);
  const content = htmlToContent(contentHtml) || item.listSummary || title;
  const summary = (extractMetaDescription(detailHtml) || item.listSummary || content)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);

  articles.push({
    id: `bton-news-${item.sourceId}`,
    title,
    slug,
    summary,
    content,
    coverImageUrl,
    isFeatured: 0,
    isPublished: 1,
    publishedAt: item.publishedAt ?? null,
  });
}

const lines = ["DELETE FROM articles WHERE id LIKE 'bton-news-%';"];

for (const article of articles) {
  lines.push(
    `INSERT INTO articles (id, title, slug, summary, content, cover_image_url, is_featured, is_published, published_at) VALUES (${[
      article.id,
      article.title,
      article.slug,
      article.summary,
      article.content,
      article.coverImageUrl,
      article.isFeatured,
      article.isPublished,
      article.publishedAt,
    ].map(sqlString).join(", ")});`
  );
}
writeFileSync(sqlOutputPath, `${lines.join("\n")}\n`, "utf8");
console.log(`Imported ${articles.length} BTON news articles.`);
for (const article of articles) {
  console.log(`+ ${article.title} -> /news/${article.slug}`);
}
console.log(`Wrote SQL file: ${sqlOutputPath}`);

if (executeRemote) {
  execSync(`npx wrangler d1 execute baoshan_cms --remote --file=${shellQuote(sqlExecutePath)}`, {
    cwd: root,
    stdio: "inherit",
  });
}
