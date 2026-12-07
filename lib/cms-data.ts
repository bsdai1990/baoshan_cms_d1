import "server-only";

import { executeStatement, queryRows, type QueryRow, type StatementValue } from "@/lib/d1";
import type {
  Article,
  Banner,
  ContactSubmission,
  NavItem,
  Product,
  ProductCategory,
  ProductImage,
  SiteSetting,
} from "@/types";

function asBoolean(value: unknown) {
  return value === true || value === 1 || value === "1";
}

async function sha256Hex(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function asStringRecord(value: unknown): Record<string, string> | null {
  if (!value) return null;

  try {
    const parsed =
      typeof value === "string" ? JSON.parse(value) : (value as Record<string, unknown>);

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    return Object.fromEntries(
      Object.entries(parsed).map(([key, item]) => [key, String(item ?? "")])
    );
  } catch {
    return null;
  }
}

type BannerRow = QueryRow & Banner;
type CategoryRow = QueryRow & ProductCategory;
type ProductImageRow = QueryRow & ProductImage;
type ProductRow = QueryRow &
  Omit<Product, "category" | "specifications" | "is_featured" | "is_published"> & {
    specifications: unknown;
    is_featured: number | boolean;
    is_published: number | boolean;
    category_ref_id: string | null;
    category_ref_name: string | null;
    category_ref_slug: string | null;
    category_ref_description: string | null;
    category_ref_sort_order: number | null;
    category_ref_created_at: string | null;
  };
type ArticleRow = QueryRow &
  Omit<Article, "is_featured" | "is_published"> & {
    is_featured: number | boolean;
    is_published: number | boolean;
  };
type SiteSettingRow = QueryRow & SiteSetting;
type ContactRow = QueryRow &
  Omit<ContactSubmission, "is_read"> & { is_read: number | boolean };
type NavItemRow = QueryRow &
  Omit<NavItem, "is_visible"> & { is_visible: number | boolean };
type AdminRow = QueryRow & {
  id: string;
  email: string;
  password_salt: string;
  password_hash: string;
};

type CountRow = QueryRow & {
  total: number;
};

function mapBanner(row: BannerRow): Banner {
  return {
    ...row,
    is_active: asBoolean(row.is_active),
  };
}

function mapCategory(row: CategoryRow): ProductCategory {
  return {
    ...row,
    sort_order: Number(row.sort_order ?? 0),
  };
}

function normalizeProductImageUrls(urls: Array<string | null | undefined>) {
  const seen = new Set<string>();
  return urls
    .map((url) => url?.trim())
    .filter((url): url is string => Boolean(url))
    .filter((url) => {
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    });
}

function mapProduct(row: ProductRow, images: ProductImage[] = []): Product {
  const category = row.category_ref_id
    ? {
        id: row.category_ref_id,
        name: row.category_ref_name ?? "",
        slug: row.category_ref_slug ?? "",
        description: row.category_ref_description,
        sort_order: Number(row.category_ref_sort_order ?? 0),
        created_at: row.category_ref_created_at ?? row.created_at,
      }
    : null;

  return {
    id: row.id,
    category_id: row.category_id,
    name: row.name,
    slug: row.slug,
    summary: row.summary,
    description: row.description,
    specifications: asStringRecord(row.specifications),
    image_url: row.image_url,
    images,
    image_urls: normalizeProductImageUrls([row.image_url, ...images.map((image) => image.image_url)]),
    is_featured: asBoolean(row.is_featured),
    is_published: asBoolean(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
    category,
  };
}

function mapArticle(row: ArticleRow): Article {
  return {
    ...row,
    is_featured: asBoolean(row.is_featured),
    is_published: asBoolean(row.is_published),
  };
}

function mapSiteSetting(row: SiteSettingRow): SiteSetting {
  return row;
}

function mapContact(row: ContactRow): ContactSubmission {
  return {
    ...row,
    is_read: asBoolean(row.is_read),
  };
}

function mapNavItem(row: NavItemRow): NavItem {
  return {
    ...row,
    is_visible: asBoolean(row.is_visible),
  };
}

export type ProductInput = {
  category_id: string | null;
  name: string;
  slug: string;
  summary: string | null;
  description: string | null;
  image_url: string | null;
  image_urls?: string[] | null;
  specifications: Record<string, string> | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
};

export type ProductCategoryInput = {
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
};

export type ArticleInput = {
  title: string;
  slug: string;
  summary: string | null;
  content: string | null;
  cover_image_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  published_at: string | null;
};

export type BannerInput = {
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  link_text: string | null;
  sort_order: number;
  is_active: boolean;
};

export async function getSiteSettings() {
  const rows = await queryRows<SiteSettingRow[]>(
    "SELECT id, `key`, value, label, updated_at FROM site_settings ORDER BY `key` ASC"
  );
  return rows.map(mapSiteSetting);
}

export async function getSettingsMap() {
  const settings = await getSiteSettings();
  return settings.reduce(
    (acc, setting) => ({ ...acc, [setting.key]: setting.value }),
    {} as Record<string, string | null>
  );
}

export async function getBanners(options?: { activeOnly?: boolean }) {
  const where = options?.activeOnly ? "WHERE is_active = 1" : "";
  const rows = await queryRows<BannerRow[]>(
    `SELECT id, title, subtitle, image_url, link_url, link_text, sort_order, is_active, created_at, updated_at
     FROM banners
     ${where}
     ORDER BY sort_order ASC, created_at DESC`
  );

  return rows.map(mapBanner);
}

export async function getProductCategories() {
  const rows = await queryRows<CategoryRow[]>(
    "SELECT id, name, slug, description, sort_order, created_at FROM bton_product_categories ORDER BY sort_order ASC, created_at ASC"
  );
  return rows.map(mapCategory);
}

export async function getProducts(options?: {
  publishedOnly?: boolean;
  featuredOnly?: boolean;
  categoryId?: string | null;
  excludeId?: string;
  limit?: number;
  slug?: string;
  id?: string;
  search?: string;
  includeImages?: boolean;
}) {
  const clauses: string[] = [];
  const params: StatementValue[] = [];
  const safeLimit = options?.limit
    ? Math.max(1, Math.min(options.limit, 50))
    : null;

  if (options?.publishedOnly) {
    clauses.push("p.is_published = 1");
  }
  if (options?.featuredOnly) {
    clauses.push("p.is_featured = 1");
  }
  if (options?.categoryId) {
    clauses.push("p.category_id = ?");
    params.push(options.categoryId);
  }
  if (options?.excludeId) {
    clauses.push("p.id <> ?");
    params.push(options.excludeId);
  }
  if (options?.slug) {
    clauses.push("p.slug = ?");
    params.push(options.slug);
  }
  if (options?.id) {
    clauses.push("p.id = ?");
    params.push(options.id);
  }
  const search = options?.search?.trim();
  if (search) {
    clauses.push("(p.name LIKE ? OR p.slug LIKE ?)");
    const keyword = `%${search}%`;
    params.push(keyword, keyword);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const limitClause = safeLimit ? "LIMIT ?" : "";
  if (safeLimit) {
    params.push(safeLimit);
  }

  const rows = await queryRows<ProductRow[]>(
    `SELECT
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
    ${whereClause}
    ORDER BY p.is_featured DESC, p.sort_order ASC, p.created_at DESC
    ${limitClause}`,
    params
  );

  const imagesByProductId = options?.includeImages === false
    ? new Map<string, ProductImage[]>()
    : await getProductImagesByProductId(rows.map((row) => row.id));
  return rows.map((row) => mapProduct(row, imagesByProductId.get(row.id) ?? []));
}

async function getProductImagesByProductId(productIds: string[]) {
  const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
  const imagesByProductId = new Map<string, ProductImage[]>();
  if (uniqueIds.length === 0) return imagesByProductId;

  const placeholders = uniqueIds.map(() => "?").join(", ");
  const rows = await queryRows<ProductImageRow[]>(
    `SELECT id, product_id, image_url, alt_text, sort_order, created_at
     FROM bton_product_images
     WHERE product_id IN (${placeholders})
     ORDER BY product_id ASC, sort_order ASC, created_at ASC`,
    uniqueIds
  );

  for (const row of rows) {
    const list = imagesByProductId.get(row.product_id) ?? [];
    list.push({
      id: row.id,
      product_id: row.product_id,
      image_url: row.image_url,
      alt_text: row.alt_text,
      sort_order: Number(row.sort_order ?? 0),
      created_at: row.created_at,
    });
    imagesByProductId.set(row.product_id, list);
  }

  return imagesByProductId;
}

export async function getProductBySlug(slug: string, publishedOnly = true) {
  const [product] = await getProducts({ slug, publishedOnly, limit: 1 });
  return product ?? null;
}

export async function getProductById(id: string) {
  const [product] = await getProducts({ id, limit: 1 });
  return product ?? null;
}

export async function getArticles(options?: {
  publishedOnly?: boolean;
  featuredOnly?: boolean;
  excludeId?: string;
  limit?: number;
  slug?: string;
  id?: string;
}) {
  const clauses: string[] = [];
  const params: StatementValue[] = [];
  const safeLimit = options?.limit
    ? Math.max(1, Math.min(options.limit, 50))
    : null;

  if (options?.publishedOnly) {
    clauses.push("is_published = 1");
  }
  if (options?.featuredOnly) {
    clauses.push("is_featured = 1");
  }
  if (options?.excludeId) {
    clauses.push("id <> ?");
    params.push(options.excludeId);
  }
  if (options?.slug) {
    clauses.push("slug = ?");
    params.push(options.slug);
  }
  if (options?.id) {
    clauses.push("id = ?");
    params.push(options.id);
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const limitClause = safeLimit ? "LIMIT ?" : "";
  if (safeLimit) {
    params.push(safeLimit);
  }

  const rows = await queryRows<ArticleRow[]>(
    `SELECT id, title, slug, summary, content, cover_image_url, is_featured, is_published, published_at, created_at, updated_at
     FROM articles
     ${whereClause}
     ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC
     ${limitClause}`,
    params
  );

  return rows.map(mapArticle);
}

export async function getArticleBySlug(slug: string, publishedOnly = true) {
  const [article] = await getArticles({ slug, publishedOnly, limit: 1 });
  return article ?? null;
}

export async function getArticleById(id: string) {
  const [article] = await getArticles({ id, limit: 1 });
  return article ?? null;
}

export async function getContacts(limit?: number) {
  const safeLimit = limit ? Math.max(1, Math.min(limit, 100)) : null;
  const rows = await queryRows<ContactRow[]>(
    `SELECT id, name, email, phone, company, message, is_read, created_at
     FROM contact_submissions
     ORDER BY created_at DESC
     ${safeLimit ? "LIMIT ?" : ""}`,
    safeLimit ? [safeLimit] : []
  );
  return rows.map(mapContact);
}

async function countRows(
  table: "bton_products" | "articles" | "banners" | "contact_submissions",
  options?: { unreadOnly?: boolean }
) {
  const clauses: string[] = [];
  if (options?.unreadOnly) {
    clauses.push("is_read = 0");
  }
  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await queryRows<CountRow[]>(`SELECT COUNT(*) AS total FROM ${table} ${whereClause}`);
  return Number(rows[0]?.total ?? 0);
}

export async function getDashboardStats() {
  const [products, articles, banners, contacts, unreadContacts] = await Promise.all([
    countRows("bton_products"),
    countRows("articles"),
    countRows("banners"),
    countRows("contact_submissions"),
    countRows("contact_submissions", { unreadOnly: true }),
  ]);

  return {
    products,
    articles,
    banners,
    contacts,
    unreadContacts,
  };
}

export async function verifyAdminCredentials(email: string, password: string) {
  const rows = await queryRows<AdminRow[]>(
    "SELECT id, email, password_salt, password_hash FROM admin_users WHERE email = ? LIMIT 1",
    [email]
  );
  const admin = rows[0];
  if (!admin) return null;

  const candidateHash = await sha256Hex(`${admin.password_salt}${password}`);

  if (candidateHash !== admin.password_hash) {
    return null;
  }

  return { id: admin.id, email: admin.email };
}

export async function getAdminAccount(email: string) {
  const rows = await queryRows<(AdminRow & { display_name: string })[]>(
    "SELECT id, email, password_salt, password_hash, display_name FROM admin_users WHERE email = ? LIMIT 1",
    [email]
  );
  const admin = rows[0];
  if (!admin) return null;

  return {
    id: admin.id,
    email: admin.email,
    display_name: admin.display_name,
  };
}

export async function updateAdminAccount(input: {
  currentEmail: string;
  email: string;
  currentPassword: string;
  newPassword?: string | null;
}) {
  const rows = await queryRows<(AdminRow & { display_name: string })[]>(
    "SELECT id, email, password_salt, password_hash, display_name FROM admin_users WHERE email = ? LIMIT 1",
    [input.currentEmail]
  );
  const admin = rows[0];
  if (!admin) {
    throw new Error("ç®¡çåè´¦å·ä¸å­å¨");
  }

  const currentHash = await sha256Hex(`${admin.password_salt}${input.currentPassword}`);
  if (currentHash !== admin.password_hash) {
    throw new Error("å½åå¯ç ä¸æ­£ç¡®");
  }

  const nextEmail = input.email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(nextEmail)) {
    throw new Error("è¯·è¾å¥ææçé®ç®±å°å");
  }

  const nextPassword = input.newPassword?.trim();
  if (nextPassword && nextPassword.length < 8) {
    throw new Error("æ°å¯ç è³å°éè¦ 8 ä½");
  }

  const nextSalt = nextPassword ? crypto.randomUUID() : admin.password_salt;
  const nextHash = nextPassword ? await sha256Hex(`${nextSalt}${nextPassword}`) : admin.password_hash;

  await executeStatement(
    `UPDATE admin_users
     SET email = ?, password_salt = ?, password_hash = ?
     WHERE id = ?`,
    [nextEmail, nextSalt, nextHash, admin.id]
  );

  return {
    id: admin.id,
    email: nextEmail,
    display_name: admin.display_name,
  };
}

async function syncProductImages(productId: string, imageUrls: string[], primaryImageUrl: string | null, altText: string) {
  const additionalImages = normalizeProductImageUrls(imageUrls).filter((url) => url !== primaryImageUrl);

  await executeStatement("DELETE FROM bton_product_images WHERE product_id = ?", [productId]);

  for (const [index, imageUrl] of additionalImages.entries()) {
    await executeStatement(
      `INSERT INTO bton_product_images (id, product_id, image_url, alt_text, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), productId, imageUrl, altText, index]
    );
  }
}

export async function createProduct(input: ProductInput) {
  const id = crypto.randomUUID();
  const imageUrls = normalizeProductImageUrls([...(input.image_urls ?? []), input.image_url]);
  const primaryImageUrl = input.image_url ?? imageUrls[0] ?? null;

  await executeStatement(
    `INSERT INTO bton_products (
      id, category_id, name, slug, summary, description, specifications, image_url,
      is_featured, is_published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.category_id,
      input.name,
      input.slug,
      input.summary,
      input.description,
      input.specifications ? JSON.stringify(input.specifications) : null,
      primaryImageUrl,
      input.is_featured,
      input.is_published,
      input.sort_order,
    ]
  );

  await syncProductImages(id, imageUrls, primaryImageUrl, input.name);
  return getProductById(id);
}

export async function updateProduct(id: string, input: ProductInput) {
  const imageUrls = normalizeProductImageUrls([...(input.image_urls ?? []), input.image_url]);
  const primaryImageUrl = input.image_url ?? imageUrls[0] ?? null;

  await executeStatement(
    `UPDATE bton_products SET
      category_id = ?,
      name = ?,
      slug = ?,
      summary = ?,
      description = ?,
      specifications = ?,
      image_url = ?,
      is_featured = ?,
      is_published = ?,
      sort_order = ?
    WHERE id = ?`,
    [
      input.category_id,
      input.name,
      input.slug,
      input.summary,
      input.description,
      input.specifications ? JSON.stringify(input.specifications) : null,
      primaryImageUrl,
      input.is_featured,
      input.is_published,
      input.sort_order,
      id,
    ]
  );

  await syncProductImages(id, imageUrls, primaryImageUrl, input.name);
  return getProductById(id);
}

export async function deleteProduct(id: string) {
  await executeStatement("DELETE FROM bton_products WHERE id = ?", [id]);
}

export async function getProductCategoryById(id: string) {
  const rows = await queryRows<CategoryRow[]>(
    "SELECT id, name, slug, description, sort_order, created_at FROM bton_product_categories WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] ? mapCategory(rows[0]) : null;
}

export async function createProductCategory(input: ProductCategoryInput) {
  const id = crypto.randomUUID();
  await executeStatement(
    `INSERT INTO bton_product_categories (id, name, slug, description, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
    [id, input.name, input.slug, input.description, input.sort_order]
  );
  return getProductCategoryById(id);
}

export async function updateProductCategory(id: string, input: ProductCategoryInput) {
  await executeStatement(
    `UPDATE bton_product_categories SET
      name = ?,
      slug = ?,
      description = ?,
      sort_order = ?
    WHERE id = ?`,
    [input.name, input.slug, input.description, input.sort_order, id]
  );
  return getProductCategoryById(id);
}

export async function deleteProductCategory(id: string) {
  await executeStatement("UPDATE bton_products SET category_id = NULL WHERE category_id = ?", [id]);
  await executeStatement("DELETE FROM bton_product_categories WHERE id = ?", [id]);
}

export async function createArticle(input: ArticleInput) {
  const id = crypto.randomUUID();
  await executeStatement(
    `INSERT INTO articles (
      id, title, slug, summary, content, cover_image_url, is_featured, is_published, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.title,
      input.slug,
      input.summary,
      input.content,
      input.cover_image_url,
      input.is_featured,
      input.is_published,
      input.published_at,
    ]
  );

  return getArticleById(id);
}

export async function updateArticle(id: string, input: ArticleInput) {
  await executeStatement(
    `UPDATE articles SET
      title = ?,
      slug = ?,
      summary = ?,
      content = ?,
      cover_image_url = ?,
      is_featured = ?,
      is_published = ?,
      published_at = ?
    WHERE id = ?`,
    [
      input.title,
      input.slug,
      input.summary,
      input.content,
      input.cover_image_url,
      input.is_featured,
      input.is_published,
      input.published_at,
      id,
    ]
  );

  return getArticleById(id);
}

export async function deleteArticle(id: string) {
  await executeStatement("DELETE FROM articles WHERE id = ?", [id]);
}

export async function createBanner(input: BannerInput) {
  const id = crypto.randomUUID();
  await executeStatement(
    `INSERT INTO banners (
      id, title, subtitle, image_url, link_url, link_text, sort_order, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.title,
      input.subtitle,
      input.image_url,
      input.link_url,
      input.link_text,
      input.sort_order,
      input.is_active,
    ]
  );

  const banners = await getBanners();
  return banners.find((banner) => banner.id === id) ?? null;
}

export async function updateBanner(id: string, input: BannerInput) {
  await executeStatement(
    `UPDATE banners SET
      title = ?,
      subtitle = ?,
      image_url = ?,
      link_url = ?,
      link_text = ?,
      sort_order = ?,
      is_active = ?
    WHERE id = ?`,
    [
      input.title,
      input.subtitle,
      input.image_url,
      input.link_url,
      input.link_text,
      input.sort_order,
      input.is_active,
      id,
    ]
  );

  const banners = await getBanners();
  return banners.find((banner) => banner.id === id) ?? null;
}

export async function deleteBanner(id: string) {
  await executeStatement("DELETE FROM banners WHERE id = ?", [id]);
}

export async function updateSiteSettings(values: Record<string, string | null>) {
  await Promise.all(
    Object.entries(values).map(([key, value]) =>
      executeStatement("UPDATE site_settings SET value = ? WHERE `key` = ?", [value, key])
    )
  );

  return getSiteSettings();
}

export async function markContactAsRead(id: string) {
  await executeStatement(
    "UPDATE contact_submissions SET is_read = 1 WHERE id = ?",
    [id]
  );
}

export async function createContactSubmission(input: {
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
}) {
  const id = crypto.randomUUID();
  await executeStatement(
    `INSERT INTO contact_submissions (
      id, name, email, phone, company, message
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.email, input.phone, input.company, input.message]
  );
}

// Navigation Items functions
export async function getNavItems(options?: { visibleOnly?: boolean }) {
  const where = options?.visibleOnly ? "WHERE is_visible = 1" : "";
  const rows = await queryRows<NavItemRow[]>(
    `SELECT id, label, href, sort_order, is_visible, created_at, updated_at
     FROM nav_items
     ${where}
     ORDER BY sort_order ASC, created_at ASC`
  );
  return rows.map(mapNavItem);
}

export async function getNavItemById(id: string) {
  const rows = await queryRows<NavItemRow[]>(
    `SELECT id, label, href, sort_order, is_visible, created_at, updated_at
     FROM nav_items
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] ? mapNavItem(rows[0]) : null;
}

export type NavItemInput = {
  label: string;
  href: string;
  sort_order: number;
  is_visible: boolean;
};

export async function createNavItem(input: NavItemInput) {
  const id = crypto.randomUUID();
  await executeStatement(
    `INSERT INTO nav_items (id, label, href, sort_order, is_visible)
     VALUES (?, ?, ?, ?, ?)`,
    [id, input.label, input.href, input.sort_order, input.is_visible]
  );
  return getNavItemById(id);
}

export async function updateNavItem(id: string, input: NavItemInput) {
  await executeStatement(
    `UPDATE nav_items SET
      label = ?,
      href = ?,
      sort_order = ?,
      is_visible = ?
    WHERE id = ?`,
    [input.label, input.href, input.sort_order, input.is_visible, id]
  );
  return getNavItemById(id);
}

export async function deleteNavItem(id: string) {
  await executeStatement("DELETE FROM nav_items WHERE id = ?", [id]);
}

export async function updateNavItemOrder(updates: Array<{ id: string; sort_order: number }>) {
  await Promise.all(
    updates.map(({ id, sort_order }) =>
      executeStatement(
        "UPDATE nav_items SET sort_order = ? WHERE id = ?",
        [sort_order, id]
      )
    )
  );
}



type TrafficMetricRow = QueryRow & {
  label?: string | null;
  views?: number | null;
  visitors?: number | null;
  product_id?: string | null;
  product_slug?: string | null;
  product_name?: string | null;
  page_type?: string | null;
  source_type?: string | null;
  search_engine?: string | null;
  country?: string | null;
};

function toMetricNumber(value: unknown) {
  return Number(value ?? 0);
}

export async function getTrafficAnalytics(days = 30) {
  const safeDays = [1, 7, 30, 90, 180, 365].includes(days) ? days : 30;
  const sinceModifier = "-" + safeDays + " days";
  const params = [sinceModifier];

  const [summaryRows, sourceRows, searchRows, countryRows, moduleRows, topProductRows, dailyRows] = await Promise.all([
    queryRows<TrafficMetricRow[]>(
      `SELECT
         COUNT(*) AS views,
         COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?)`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT source_type, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?)
       GROUP BY source_type
       ORDER BY views DESC`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT COALESCE(search_engine, 'Unknown') AS search_engine, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?) AND source_type = 'search'
       GROUP BY COALESCE(search_engine, 'Unknown')
       ORDER BY views DESC
       LIMIT 10`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT COALESCE(country, 'Unknown') AS country, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?)
       GROUP BY COALESCE(country, 'Unknown')
       ORDER BY views DESC
       LIMIT 20`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT page_type, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?)
       GROUP BY page_type
       ORDER BY views DESC`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT
         v.product_id,
         COALESCE(bp.slug, p.slug, v.product_slug) AS product_slug,
         COALESCE(bp.name, p.name, v.product_slug) AS product_name,
         COUNT(*) AS views,
         COUNT(DISTINCT v.visitor_hash) AS visitors
       FROM site_page_views v
       LEFT JOIN bton_products bp ON bp.id = v.product_id
       LEFT JOIN products p ON p.id = v.product_id
       WHERE v.created_at >= datetime('now', ?) AND v.page_type = 'product_detail'
       GROUP BY v.product_id, COALESCE(bp.slug, p.slug, v.product_slug), COALESCE(bp.name, p.name, v.product_slug)
       ORDER BY views DESC
       LIMIT 20`,
      params
    ),
    queryRows<TrafficMetricRow[]>(
      `SELECT date(created_at) AS label, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors
       FROM site_page_views
       WHERE created_at >= datetime('now', ?)
       GROUP BY date(created_at)
       ORDER BY label ASC`,
      params
    ),
  ]);

  const summary = summaryRows[0] ?? {};

  return {
    days: safeDays,
    totalViews: toMetricNumber(summary.views),
    uniqueVisitors: toMetricNumber(summary.visitors),
    sources: sourceRows.map((row) => ({
      sourceType: String(row.source_type ?? "direct"),
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
    searchEngines: searchRows.map((row) => ({
      searchEngine: String(row.search_engine ?? "Unknown"),
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
    countries: countryRows.map((row) => ({
      country: String(row.country ?? "Unknown"),
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
    modules: moduleRows.map((row) => ({
      pageType: String(row.page_type ?? "other"),
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
    topProducts: topProductRows.map((row) => ({
      productId: row.product_id ? String(row.product_id) : null,
      slug: row.product_slug ? String(row.product_slug) : null,
      name: row.product_name ? String(row.product_name) : "Unknown Product",
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
    daily: dailyRows.map((row) => ({
      date: String(row.label ?? ""),
      views: toMetricNumber(row.views),
      visitors: toMetricNumber(row.visitors),
    })),
  };
}
