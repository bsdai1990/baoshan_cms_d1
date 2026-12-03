import type { MetadataRoute } from "next";

import {
  getPublicArticles,
  getPublicProductCategories,
  getPublicProducts,
} from "@/lib/public-data";
import { SITE_URL } from "@/lib/seo";

function route(path: string, options?: { lastModified?: string | Date; priority?: number; changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"] }) {
  return {
    url: new URL(path, SITE_URL).toString(),
    lastModified: options?.lastModified ? new Date(options.lastModified) : new Date(),
    changeFrequency: options?.changeFrequency ?? "weekly",
    priority: options?.priority ?? 0.7,
  } satisfies MetadataRoute.Sitemap[number];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const products = getPublicProducts({ publishedOnly: true });
  const categories = getPublicProductCategories();
  const articles = getPublicArticles({ publishedOnly: true });

  return [
    route("/", { priority: 1, changeFrequency: "weekly" }),
    route("/products", { priority: 0.95, changeFrequency: "weekly" }),
    ...categories.map((category) =>
      route(`/products?category=${encodeURIComponent(category.slug)}`, {
        lastModified: category.created_at,
        priority: 0.8,
        changeFrequency: "weekly",
      })
    ),
    ...products.map((product) =>
      route(`/products/${product.slug}`, {
        lastModified: product.updated_at || product.created_at,
        priority: 0.85,
        changeFrequency: "monthly",
      })
    ),
    route("/news", { priority: 0.65, changeFrequency: "weekly" }),
    ...articles.map((article) =>
      route(`/news/${article.slug}`, {
        lastModified: article.updated_at || article.published_at || article.created_at,
        priority: 0.65,
        changeFrequency: "monthly",
      })
    ),
    route("/about", { priority: 0.5, changeFrequency: "monthly" }),
    route("/contact", { priority: 0.6, changeFrequency: "monthly" }),
  ];
}
