import { ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  getPublicArticles,
  getPublicBanners,
  getPublicProductCategories,
  getPublicProducts,
  getPublicSettingsMap,
} from "@/lib/public-data";
import { getProductThumbnailUrl } from "@/lib/product-image";
import { getSeoSiteDescription, getSeoSiteName } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return {
    title: { absolute: `${getSeoSiteName()} - ${getSeoSiteDescription()}` },
    description: getSeoSiteDescription(),
  };
}

export const revalidate = false;

type PublicProduct = ReturnType<typeof getPublicProducts>[number];

function pickTopViewedProductsByCategory(products: PublicProduct[], categories: ReturnType<typeof getPublicProductCategories>) {
  const topByCategory = new Map<string, PublicProduct>();

  for (const product of products) {
    if (!product.category_id) continue;
    const current = topByCategory.get(product.category_id);
    const currentViews = current?.view_count ?? 0;
    const productViews = product.view_count ?? 0;

    if (
      !current ||
      productViews > currentViews ||
      (productViews === currentViews && product.sort_order < current.sort_order)
    ) {
      topByCategory.set(product.category_id, product);
    }
  }

  return categories
    .map((category) => topByCategory.get(category.id))
    .filter((product): product is PublicProduct => Boolean(product));
}

function getLatestBtonArticles() {
  const allArticles = getPublicArticles({ publishedOnly: true });
  const btonArticles = allArticles.filter((article) => article.id.startsWith("bton-news-"));
  return (btonArticles.length > 0 ? btonArticles : allArticles).slice(0, 3);
}


export default function HomePage() {
  const banners = getPublicBanners({ activeOnly: true });
  const categories = getPublicProductCategories();
  const products = getPublicProducts({ publishedOnly: true });
  const recommendedProducts = getPublicProducts({ publishedOnly: true, featuredOnly: true, limit: 6 });
  const featuredProducts = pickTopViewedProductsByCategory(products, categories);
  const articles = getLatestBtonArticles();
  const settingsMap = getPublicSettingsMap();
  const heroBanner = banners[0];
  const wechatQrcode = settingsMap.wechat_qrcode;

  const heroProducts = recommendedProducts.slice(0, 3);

  return (
    <div className="bg-slate-950 text-white">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.38),transparent_32%),radial-gradient(circle_at_80%_20%,rgba(34,211,238,0.28),transparent_26%),linear-gradient(135deg,#020617_0%,#0f172a_48%,#082f49_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-white/10 px-4 py-2 text-sm text-cyan-100 backdrop-blur">
                <Sparkles size={16} />
                Optical communication products for modern networks
              </div>
              <h1 className="mt-7 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight">
                Build faster, cleaner and more reliable optical networks.
              </h1>
              <p className="mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed">
                {heroBanner?.subtitle ??
                  "Baoshan Optical provides optical transceivers, AOC, DAC and connectivity products for carriers, data centers and enterprise networks."}
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/products"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-6 py-3 font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-300 transition-colors"
                >
                  Explore Products <ArrowRight size={18} />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 px-6 py-3 font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  Get a Quote
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl">
                {[
                  ["20+", "Years Experience"],
                  [String(products.length), "Catalog Products"],
                  [String(categories.length), "Core Categories"],
                  ["Global", "Supply Capability"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur">
                    <div className="text-2xl font-bold text-white">{value}</div>
                    <div className="mt-1 text-xs text-slate-300">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 rounded-[2rem] bg-cyan-400/20 blur-3xl" />
              <div className="relative rounded-[2rem] border border-white/10 bg-white/10 p-4 shadow-2xl backdrop-blur-xl">
                <div className="rounded-[1.5rem] bg-slate-900/90 p-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-sm text-slate-400">Featured Modules</div>
                      <div className="font-semibold">High-performance portfolio</div>
                    </div>
                    <div className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs text-emerald-300">In Stock</div>
                  </div>
                  <div className="mt-4 grid gap-4">
                    {heroProducts.map((product) => (
                      <Link
                        key={product.id}
                        href={`/products/${product.slug}`}
                        className="group flex items-center gap-4 rounded-2xl bg-white p-3 text-slate-900 transition-transform hover:-translate-y-1"
                      >
                        <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-slate-100">
                          {product.image_url ? (
                            <Image
                              src={getProductThumbnailUrl(product.image_url) ?? product.image_url}
                              alt={product.name}
                              fill
                              sizes="80px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="h-full w-full bg-gradient-to-br from-blue-100 to-cyan-100" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold group-hover:text-blue-700">{product.name}</div>
                          <div className="mt-1 truncate text-sm text-slate-500">{product.category?.name}</div>
                        </div>
                        <ArrowRight className="text-slate-400 group-hover:text-blue-700" size={18} />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pt-16 pb-10 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Featured Products</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Top viewed product from each category</h2>
            <p className="mt-4 text-slate-500">
              One leading product is selected from every category by view count, with category order used as a stable fallback.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {featuredProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-blue-50">
                  {product.image_url ? (
                    <img
                      src={getProductThumbnailUrl(product.image_url) ?? product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <div className="p-3">
                  {product.category && (
                    <span className="line-clamp-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                      {product.category.name}
                    </span>
                  )}
                  <h3 className="mt-2 line-clamp-2 min-h-10 text-sm font-semibold leading-5 group-hover:text-blue-700">{product.name}</h3>
                  {product.summary && <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{product.summary}</p>}
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-400">{product.view_count ?? 0} views</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                      Details <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-10 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Insights</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">Latest BTON news updates</h2>
            </div>
            <Link href="/news" className="inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900">
              More news <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((article) => (
              <Link key={article.id} href={`/news/${article.slug}`} className="group flex gap-4 rounded-3xl border border-slate-200 p-5 transition-all hover:-translate-y-1 hover:shadow-lg">
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-400">
                    {article.published_at ? new Date(article.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "News"}
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-lg font-semibold group-hover:text-blue-700">{article.title}</h3>
                  {article.summary && <p className="mt-3 line-clamp-3 text-sm text-slate-500">{article.summary}</p>}
                </div>
                <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:h-28 sm:w-28">
                  {article.cover_image_url ? (
                    <Image
                      src={article.cover_image_url}
                      alt={article.title}
                      fill
                      sizes="112px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-blue-50 to-cyan-100" />
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="bg-white pt-8 pb-16 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm lg:grid-cols-[1fr_auto] lg:items-center lg:p-10">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Contact</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">Get in touch with our team</h2>
              <p className="mt-4 max-w-2xl text-slate-500">
                Contact us for product selection, quotation and technical support.
              </p>
              <div className="mt-6 grid gap-3 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <div className="font-semibold text-slate-950">Phone</div>
                  <div className="mt-1">{settingsMap.company_phone ?? "021-XXXXXXXX"}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-950">WeChat / WhatsApp</div>
                  <div className="mt-1">{settingsMap.contact_wechat_whatsapp ?? settingsMap.company_phone ?? "+86-13590418442"}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-950">Email</div>
                  <div className="mt-1 break-all">{settingsMap.company_email ?? "info@example.com"}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-950">Address</div>
                  <div className="mt-1">{settingsMap.company_address ?? "Baoshan District, Shanghai"}</div>
                </div>
              </div>
            </div>

            {wechatQrcode && (
              <div className="w-full rounded-3xl border border-slate-200 bg-slate-50 p-4 text-center sm:w-52">
                <img src={wechatQrcode} alt="WeChat QR code" className="mx-auto h-40 w-40 rounded-2xl bg-white object-contain p-2" />
                <div className="mt-3 text-sm font-semibold text-slate-900">WeChat</div>
                <p className="mt-1 text-xs text-slate-500">Scan to contact us</p>
              </div>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
