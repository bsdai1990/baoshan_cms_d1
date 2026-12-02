"use client";

import { ArrowRight, Grid3X3, Layers3, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { getProductThumbnailUrl } from "@/lib/product-image";
import type { Product, ProductCategory } from "@/types";

export default function ProductListDemoClient({
  categories,
  products,
}: {
  categories: ProductCategory[];
  products: Product[];
}) {
  const searchParams = useSearchParams();
  const categorySlug = searchParams.get("category") ?? "";
  const [keyword, setKeyword] = useState("");

  const categoryCounts = useMemo(
    () =>
      new Map(
        categories.map((category) => [
          category.slug,
          products.filter((product) => product.category?.slug === category.slug).length,
        ])
      ),
    [categories, products]
  );

  const activeCategory = categories.find((category) => category.slug === categorySlug);

  const filteredProducts = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory = categorySlug ? product.category?.slug === categorySlug : true;
      const matchesKeyword = normalizedKeyword
        ? [product.name, product.summary, product.category?.name]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(normalizedKeyword)
        : true;

      return matchesCategory && matchesKeyword;
    });
  }, [categorySlug, keyword, products]);

  const featuredCategories = categories.slice(0, 6);

  return (
    <div className="bg-slate-50 text-slate-950">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.38),transparent_30%),radial-gradient(circle_at_85%_10%,rgba(34,211,238,0.24),transparent_28%),linear-gradient(135deg,#020617_0%,#0f172a_54%,#082f49_100%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-white/10 px-4 py-2 text-sm text-cyan-100 backdrop-blur">
              <Grid3X3 size={16} />
              Product Catalog
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl font-bold tracking-tight">
              Optical products, organized for faster selection.
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed">
              Browse optical transceivers, AOC, DAC and connectivity products by category, application and product type.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              [String(products.length), "Catalog Products"],
              [String(categories.length), "Product Categories"],
              ["WebP", "Optimized Thumbnails"],
              ["1:1", "Clean Image Ratio"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="text-2xl font-bold">{value}</div>
                <div className="mt-1 text-xs text-slate-300">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex gap-3 overflow-x-auto pb-1">
            <Link
              href="/products-demo"
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                !categorySlug ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Products <span className="opacity-70">{products.length}</span>
            </Link>
            {featuredCategories.map((category) => (
              <Link
                key={category.id}
                href={`/products-demo?category=${category.slug}`}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  categorySlug === category.slug
                    ? "bg-slate-950 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {category.name} <span className="opacity-70">{categoryCounts.get(category.slug) ?? 0}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid lg:grid-cols-[280px_1fr] gap-8">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Layers3 size={18} className="text-blue-700" />
                Categories
              </div>
              <nav className="mt-5 space-y-1">
                <Link
                  href="/products-demo"
                  className={`flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm transition-colors ${
                    !categorySlug ? "bg-blue-700 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>All Products</span>
                  <span className="text-xs opacity-70">{products.length}</span>
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/products-demo?category=${category.slug}`}
                    className={`flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm transition-colors ${
                      categorySlug === category.slug
                        ? "bg-blue-700 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span className="truncate">{category.name}</span>
                    <span className="ml-2 text-xs opacity-70">{categoryCounts.get(category.slug) ?? 0}</span>
                  </Link>
                ))}
              </nav>
            </div>
          </aside>

          <div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
                    {activeCategory ? activeCategory.name : "All Products"}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight">
                    {filteredProducts.length} products available
                  </h2>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative block min-w-0 sm:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      value={keyword}
                      onChange={(event) => setKeyword(event.target.value)}
                      placeholder="Search products..."
                      className="h-12 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition-colors focus:border-blue-500 focus:bg-white"
                    />
                  </label>
                  <div className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-medium text-slate-600">
                    <SlidersHorizontal size={17} />
                    Static catalog
                  </div>
                </div>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
                No products found. Try another category or keyword.
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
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
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">No Image</div>
                      )}
                    </div>
                    <div className="p-5">
                      {product.category && (
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {product.category.name}
                        </span>
                      )}
                      <h3 className="mt-3 line-clamp-1 text-lg font-semibold text-slate-950 group-hover:text-blue-700">
                        {product.name}
                      </h3>
                      {product.summary && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{product.summary}</p>}
                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="text-sm font-medium text-slate-500">Product details</span>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-white transition-colors group-hover:bg-blue-700">
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
