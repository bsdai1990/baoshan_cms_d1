"use client";

import { ArrowRight, Layers3, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { getProductThumbnailUrl } from "@/lib/product-image";
import type { Product, ProductCategory } from "@/types";

export default function ProductListDemoClient({
  categories,
  products,
  basePath = "/products-demo",
}: {
  categories: ProductCategory[];
  products: Product[];
  basePath?: string;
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


  return (
    <div className="bg-slate-50 text-slate-950">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid lg:h-[calc(100vh-8rem)] lg:grid-cols-[280px_1fr] gap-8 lg:overflow-hidden">
          <aside className="hidden lg:block lg:h-full lg:overflow-hidden">
            <div className="sticky top-24 flex max-h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Layers3 size={18} className="text-blue-700" />
                Categories
              </div>
              <nav className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 overscroll-contain">
                <Link
                  href={basePath}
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
                    href={`${basePath}?category=${category.slug}`}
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

          <div className="lg:h-full lg:overflow-y-auto lg:pr-2 lg:overscroll-contain">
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
                  <div className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 px-4 text-sm font-medium text-slate-600">
                    Showing {filteredProducts.length} of {products.length}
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
