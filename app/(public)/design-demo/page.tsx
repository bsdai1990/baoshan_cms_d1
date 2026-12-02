import { ArrowRight, CheckCircle2, Cpu, Factory, Globe2, Layers3, ShieldCheck, Sparkles, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  getPublicArticles,
  getPublicBanners,
  getPublicProductCategories,
  getPublicProducts,
} from "@/lib/public-data";
import { getProductThumbnailUrl } from "@/lib/product-image";

export const metadata: Metadata = {
  title: "Homepage Design Demo",
  description: "A modern homepage design concept for Baoshan Optical.",
};

export const revalidate = false;

const gradients = [
  "from-blue-600 to-cyan-500",
  "from-indigo-600 to-blue-500",
  "from-cyan-600 to-teal-500",
  "from-sky-600 to-indigo-500",
  "from-blue-700 to-slate-600",
  "from-violet-600 to-blue-500",
];

const solutionCards = [
  {
    icon: Cpu,
    title: "Data Center Interconnect",
    text: "High-speed optical modules, AOC and DAC solutions for scalable cloud infrastructure.",
  },
  {
    icon: Globe2,
    title: "Carrier Transmission",
    text: "Stable long-distance optical links for metro, backbone and access network deployments.",
  },
  {
    icon: Factory,
    title: "Enterprise Networks",
    text: "Reliable connectivity products for campus, industrial and enterprise switching systems.",
  },
];

export default function DesignDemoPage() {
  const banners = getPublicBanners({ activeOnly: true });
  const categories = getPublicProductCategories();
  const products = getPublicProducts({ publishedOnly: true });
  const featuredProducts = getPublicProducts({ publishedOnly: true, featuredOnly: true, limit: 6 });
  const articles = getPublicArticles({ publishedOnly: true, limit: 3 });
  const heroBanner = banners[0];

  const categoryCards = categories.slice(0, 6).map((category, index) => ({
    ...category,
    count: products.filter((product) => product.category?.slug === category.slug).length,
    gradient: gradients[index % gradients.length],
  }));

  const heroProducts = featuredProducts.slice(0, 3);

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
                  ["254", "Catalog Products"],
                  ["6", "Core Categories"],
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

      <section className="bg-slate-950 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">Product Categories</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">Browse by network requirement</h2>
            </div>
            <Link href="/products" className="inline-flex items-center gap-2 text-cyan-300 hover:text-cyan-200">
              View all categories <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categoryCards.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition-all hover:-translate-y-1 hover:bg-white/[0.08]"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${category.gradient}`}>
                  <Layers3 size={22} />
                </div>
                <h3 className="mt-5 text-xl font-semibold group-hover:text-cyan-200">{category.name}</h3>
                <p className="mt-3 min-h-12 text-sm text-slate-400">
                  {category.description ?? "Explore reliable products designed for optical communication applications."}
                </p>
                <div className="mt-5 flex items-center justify-between text-sm">
                  <span className="text-slate-300">{category.count} products</span>
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    Explore <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Featured Products</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">Clean product cards for faster decision-making</h2>
            <p className="mt-4 text-slate-500">
              Product cards use compressed square thumbnails, clear categories and short descriptions for a modern catalog experience.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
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
                <div className="p-5">
                  {product.category && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {product.category.name}
                    </span>
                  )}
                  <h3 className="mt-3 line-clamp-1 text-lg font-semibold group-hover:text-blue-700">{product.name}</h3>
                  {product.summary && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{product.summary}</p>}
                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700">
                    View details <ArrowRight size={14} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Why Baoshan Optical</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">Built for reliable supply and technical confidence</h2>
              <div className="mt-8 grid gap-4">
                {[
                  "Broad product coverage across transceivers, AOC and DAC cables.",
                  "Stable performance for carrier, data center and enterprise applications.",
                  "Fast response for product selection, quotation and technical support.",
                  "Static product catalog with optimized thumbnails for better browsing speed.",
                ].map((item) => (
                  <div key={item} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm">
                    <CheckCircle2 className="mt-0.5 text-emerald-500" size={20} />
                    <span className="text-slate-600">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, title: "Quality Control", text: "Consistent optical performance and compatibility checks." },
                { icon: Truck, title: "Fast Delivery", text: "Catalog-driven products for quick quotation and fulfillment." },
                ...solutionCards.slice(0, 2),
              ].map((card) => (
                <div key={card.title} className="rounded-3xl bg-white p-6 shadow-sm">
                  <card.icon className="text-blue-700" size={28} />
                  <h3 className="mt-5 font-semibold">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-500">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-20 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Insights</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">Latest industry updates</h2>
            </div>
            <Link href="/news" className="inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900">
              More news <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((article) => (
              <Link key={article.id} href={`/news/${article.slug}`} className="rounded-3xl border border-slate-200 p-6 transition-all hover:-translate-y-1 hover:shadow-lg">
                <div className="text-sm text-slate-400">
                  {article.published_at ? new Date(article.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "News"}
                </div>
                <h3 className="mt-4 line-clamp-2 text-lg font-semibold hover:text-blue-700">{article.title}</h3>
                {article.summary && <p className="mt-3 line-clamp-3 text-sm text-slate-500">{article.summary}</p>}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-950 px-4 py-20">
        <div className="max-w-5xl mx-auto overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-600 to-cyan-500 p-8 text-center shadow-2xl shadow-blue-900/30 sm:p-12">
          <h2 className="text-3xl font-bold tracking-tight">Ready to upgrade your optical product catalog?</h2>
          <p className="mt-4 text-blue-50">
            This demo keeps your current CMS modules but presents them with a cleaner, faster and more contemporary storefront layout.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/products" className="rounded-full bg-white px-6 py-3 font-semibold text-blue-700 hover:bg-blue-50">
              Browse Products
            </Link>
            <Link href="/contact" className="rounded-full border border-white/50 px-6 py-3 font-semibold text-white hover:bg-white/10">
              Contact Sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

