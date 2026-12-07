import { NextResponse } from "next/server";

import { executeStatement, queryRows } from "@/lib/d1";

const SEARCH_ENGINES: Array<[string, string]> = [
  ["google.", "Google"],
  ["bing.com", "Bing"],
  ["yahoo.", "Yahoo"],
  ["duckduckgo.com", "DuckDuckGo"],
  ["baidu.com", "Baidu"],
  ["yandex.", "Yandex"],
  ["sogou.com", "Sogou"],
  ["so.com", "360 Search"],
];

const SOCIAL_HOSTS = ["facebook.com", "linkedin.com", "twitter.com", "x.com", "youtube.com", "instagram.com"];

function cleanPath(value: unknown) {
  const path = typeof value === "string" ? value : "/";
  if (!path.startsWith("/")) return "/";
  return path.split("#")[0].slice(0, 500) || "/";
}

function classifyPage(path: string) {
  const pathname = path.split("?")[0];
  if (pathname === "/") return "home";
  if (pathname === "/products") return "products";
  if (pathname.startsWith("/products/")) return "product_detail";
  if (pathname === "/news") return "news";
  if (pathname.startsWith("/news/")) return "news_detail";
  if (pathname === "/about") return "about";
  if (pathname === "/contact") return "contact";
  return "other";
}

function getProductSlug(path: string) {
  const pathname = path.split("?")[0];
  if (!pathname.startsWith("/products/")) return null;
  return decodeURIComponent(pathname.replace("/products/", "")).slice(0, 180) || null;
}

function parseReferrer(referrer: unknown, host: string | null) {
  const value = typeof referrer === "string" ? referrer.slice(0, 1000) : "";
  if (!value) return { referrer: null, referrerHost: null, sourceType: "direct", searchEngine: null };

  try {
    const url = new URL(value);
    const referrerHost = url.hostname.replace(/^www\./, "").toLowerCase();
    const currentHost = host?.replace(/^www\./, "").toLowerCase() ?? "";
    const searchEngine = SEARCH_ENGINES.find(([needle]) => referrerHost.includes(needle))?.[1] ?? null;
    const isSocial = SOCIAL_HOSTS.some((needle) => referrerHost.includes(needle));

    return {
      referrer: value,
      referrerHost,
      sourceType: currentHost && referrerHost === currentHost ? "internal" : searchEngine ? "search" : isSocial ? "social" : "referral",
      searchEngine,
    };
  } catch {
    return { referrer: value, referrerHost: null, sourceType: "referral", searchEngine: null };
  }
}

async function sha256Hex(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const path = cleanPath(body.path);
    const pageType = classifyPage(path);

    if (path.startsWith("/admin") || path.startsWith("/api") || path.startsWith("/_next")) {
      return NextResponse.json({ success: true, skipped: true });
    }

    const url = new URL(request.url);
    const { referrer, referrerHost, sourceType, searchEngine } = parseReferrer(body.referrer, url.hostname);
    const countryHeader = request.headers.get("cf-ipcountry") || request.headers.get("x-vercel-ip-country");
    const country = countryHeader && countryHeader !== "XX" ? countryHeader.slice(0, 8).toUpperCase() : "Unknown";
    const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 300);
    const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "";
    const visitorHash = ip || userAgent ? await sha256Hex(`${ip}|${userAgent}`) : null;

    const productSlug = getProductSlug(path);
    let productId: string | null = null;

    if (productSlug) {
      const rows = await queryRows<Array<{ id: string }>>(
        `SELECT id FROM bton_products WHERE slug = ?
         UNION ALL
         SELECT id FROM products WHERE slug = ?
         LIMIT 1`,
        [productSlug, productSlug]
      );
      productId = rows[0]?.id ?? null;
    }

    await executeStatement(
      `INSERT INTO site_page_views (
        id, path, page_type, product_id, product_slug, referrer, referrer_host,
        source_type, search_engine, country, visitor_hash, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        path,
        pageType,
        productId,
        productSlug,
        referrer,
        referrerHost,
        sourceType,
        searchEngine,
        country,
        visitorHash,
        userAgent,
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Analytics tracking error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
