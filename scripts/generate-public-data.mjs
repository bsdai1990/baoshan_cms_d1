import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function shellQuote(value) {
  return `"${String(value).replace(/\r?\n/g, " ").replace(/"/g, '\\"')}"`;
}

function query(sql) {
  const command = `npx wrangler d1 execute baoshan_cms --remote --command=${shellQuote(sql)}`;
  const stdout = execSync(command, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const jsonStart = stdout.indexOf("[\n");
  if (jsonStart < 0) {
    throw new Error(`Unable to parse wrangler output for query: ${sql}`);
  }
  const payload = JSON.parse(stdout.slice(jsonStart));
  return payload[0]?.results ?? [];
}

function optionalQuery(sql) {
  try {
    return query(sql);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("no such table")) return [];
    throw error;
  }
}

function hasBtonProducts() {
  try {
    const rows = query("SELECT COUNT(*) AS total FROM bton_products");
    return Number(rows[0]?.total ?? 0) > 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("no such table")) return false;
    throw error;
  }
}

const useBtonProducts = hasBtonProducts();
const productCategoriesSql = useBtonProducts
  ? "SELECT id, name, slug, description, sort_order, created_at FROM bton_product_categories ORDER BY sort_order ASC, created_at ASC"
  : "SELECT id, name, slug, description, sort_order, created_at FROM product_categories ORDER BY sort_order ASC, created_at ASC";
const productsSql = useBtonProducts
  ? `SELECT
      p.id,
      p.category_id,
      p.name,
      p.slug,
      p.summary,
      p.description,
      p.specifications,
      p.image_url,
      p.is_featured,
      p.is_published,
      COALESCE(v.view_count, 0) AS view_count,
      p.sort_order,
      p.created_at,
      p.updated_at,
      c.id AS category_ref_id,
      c.name AS category_ref_name,
      c.slug AS category_ref_slug,
      c.description AS category_ref_description,
      c.sort_order AS category_ref_sort_order,
      c.created_at AS category_ref_created_at
    FROM bton_products p
    LEFT JOIN bton_product_categories c ON c.id = p.category_id
    LEFT JOIN product_view_stats v ON v.product_id = p.id
    ORDER BY p.sort_order ASC, p.created_at DESC`
  : `SELECT
      p.id,
      p.category_id,
      p.name,
      p.slug,
      p.summary,
      p.description,
      p.specifications,
      p.image_url,
      p.is_featured,
      p.is_published,
      COALESCE(v.view_count, 0) AS view_count,
      p.sort_order,
      p.created_at,
      p.updated_at,
      c.id AS category_ref_id,
      c.name AS category_ref_name,
      c.slug AS category_ref_slug,
      c.description AS category_ref_description,
      c.sort_order AS category_ref_sort_order,
      c.created_at AS category_ref_created_at
    FROM products p
    LEFT JOIN product_categories c ON c.id = p.category_id
    LEFT JOIN product_view_stats v ON v.product_id = p.id
    ORDER BY p.sort_order ASC, p.created_at DESC`;
const productImagesSql = useBtonProducts
  ? "SELECT id, product_id, image_url, alt_text, sort_order, created_at FROM bton_product_images ORDER BY product_id ASC, sort_order ASC, created_at ASC"
  : "SELECT id, product_id, image_url, alt_text, sort_order, created_at FROM product_images ORDER BY product_id ASC, sort_order ASC, created_at ASC";

const data = {
  generatedAt: new Date().toISOString(),
  settings: query('SELECT id, "key", value, label, updated_at FROM site_settings ORDER BY "key" ASC'),
  navItems: query("SELECT id, label, href, sort_order, is_visible, created_at, updated_at FROM nav_items ORDER BY sort_order ASC, created_at ASC"),
  banners: query("SELECT id, title, subtitle, image_url, link_url, link_text, sort_order, is_active, created_at, updated_at FROM banners ORDER BY sort_order ASC, created_at DESC"),
  productCategories: query(productCategoriesSql),
  products: query(productsSql),
  productImages: optionalQuery(productImagesSql),
  articles: query("SELECT id, title, slug, summary, content, cover_image_url, is_featured, is_published, published_at, created_at, updated_at FROM articles ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC"),
};

mkdirSync(join(root, "data"), { recursive: true });
writeFileSync(join(root, "data", "public-data.json"), `${JSON.stringify(data, null, 2)}\n`, "utf8");
console.log(
  `Generated public data snapshot: ${data.products.length} products, ${data.productCategories.length} categories, ${data.articles.length} articles. Product source: ${useBtonProducts ? "bton_products" : "products"}.`
);

