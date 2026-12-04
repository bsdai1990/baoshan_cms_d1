import { ArrowLeft, ArrowRight, FileText, Layers3, Mail, PackageCheck, Phone, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getPublicProductBySlug,
  getPublicProducts,
} from "@/lib/public-data";
import { getProductThumbnailUrl } from "@/lib/product-image";
import { absoluteUrl, getSeoSiteName, truncateDescription } from "@/lib/seo";
import ProductImageViewer from "@/components/public/ProductImageViewer";
import ProductViewTracker from "@/components/public/ProductViewTracker";

export const dynamicParams = false;
export const revalidate = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPublicProducts({ publishedOnly: true }).map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug, false);

  if (!product) return { title: "Product Not Found" };

  const specs = (product.specifications as Record<string, string> | null) ?? {};
  const productType = product.category?.name ?? specs["Product Type"] ?? "Optical Product";
  const siteName = getSeoSiteName();
  const title = product.name.toLowerCase().includes(productType.toLowerCase())
    ? product.name
    : `${product.name} ${productType}`;
  const description = truncateDescription(
    product.summary ||
      product.description ||
      `${product.name} is a ${productType} for optical communication networks. View specifications and request a quote from ${siteName}.`
  );
  const canonicalPath = `/products/${product.slug}`;
  const imageUrl = product.image_url ? absoluteUrl(product.image_url) : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${title} | ${siteName}`,
      description,
      url: canonicalPath,
      type: "website",
      images: imageUrl ? [{ url: imageUrl, alt: product.name }] : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

function getPrimarySpecs(specs: Record<string, string>) {
  const preferredKeys = ["Product Type", "Data Rate", "Distance", "Wavelength", "Connector", "Temperature"];
  const preferred = preferredKeys
    .filter((key) => specs[key])
    .map((key) => [key, specs[key]] as const);

  if (preferred.length >= 4) return preferred.slice(0, 4);

  const rest = Object.entries(specs).filter(([key]) => !preferredKeys.includes(key));
  return [...preferred, ...rest].slice(0, 4);
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug, true);

  if (!product) notFound();

  const relatedProducts = product.category_id
    ? await getPublicProducts({
        categoryId: product.category_id,
        excludeId: product.id,
        publishedOnly: true,
        limit: 3,
      })
    : [];

  const specs = (product.specifications as Record<string, string> | null) ?? {};
  const primarySpecs = getPrimarySpecs(specs);
  const specEntries = Object.entries(specs);
  const productType = product.category?.name ?? specs["Product Type"] ?? "Optical Product";
  const siteName = getSeoSiteName();
  const seoDescription = truncateDescription(
    product.summary ||
      product.description ||
      `${product.name} is a ${productType} for optical communication networks. View specifications and request a quote from ${siteName}.`,
    220
  );
  const productUrl = absoluteUrl(`/products/${product.slug}`);
  const productImages = (product.image_urls ?? []).map((imageUrl) => absoluteUrl(imageUrl));
  const partNumber = specs["Part Number"] ?? specs["Model"] ?? undefined;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: seoDescription,
    url: productUrl,
    image: productImages.length > 0 ? productImages : undefined,
    sku: partNumber ?? product.id,
    mpn: partNumber,
    category: productType,
    brand: {
      "@type": "Brand",
      name: siteName,
    },
    additionalProperty: specEntries.map(([name, value]) => ({
      "@type": "PropertyValue",
      name,
      value,
    })),
  };

  return (
    <div className="bg-slate-50 text-slate-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductViewTracker productId={product.id} slug={product.slug} />
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link href="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <Link href="/products" className="hover:text-blue-700">Products</Link>
            {product.category && (
              <>
                <span>/</span>
                <Link href={`/products?category=${product.category.slug}`} className="hover:text-blue-700">
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="font-medium text-slate-900">{product.name}</span>
          </nav>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-8 lg:gap-12">
          <section>
            <ProductImageViewer src={product.image_url} images={product.image_urls} alt={product.name} />
          </section>

          <section>
            {product.category && (
              <Link
                href={`/products?category=${product.category.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
              >
                <Layers3 size={16} />
                {product.category.name}
              </Link>
            )}

            <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
              {product.name}
            </h1>

            {product.summary && (
              <p className="mt-5 text-lg leading-relaxed text-slate-600">
                {product.summary}
              </p>
            )}

            {primarySpecs.length > 0 && (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {primarySpecs.map(([key, value]) => (
                  <div key={key} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{key}</div>
                    <div className="mt-2 font-semibold text-slate-950">{value}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { icon: PackageCheck, title: "Catalog Ready", text: "Product data is structured for fast review." },
                  { icon: ShieldCheck, title: "Reliable Supply", text: "Built for optical network applications." },
                  { icon: FileText, title: "Specs Included", text: "Key parameters are listed below." },
                ].map((item) => (
                  <div key={item.title}>
                    <item.icon className="text-blue-700" size={24} />
                    <div className="mt-3 font-semibold">{item.title}</div>
                    <p className="mt-1 text-sm text-slate-500">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-blue-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-800"
              >
                <Mail size={18} />
                Request Quote
              </Link>
              <Link
                href="tel:021-XXXXXXXX"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition-colors hover:border-blue-700 hover:text-blue-700"
              >
                <Phone size={18} />
                Call Sales
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-12 grid lg:grid-cols-[1fr_360px] gap-8">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
            <h2 className="text-2xl font-bold tracking-tight">Product Details</h2>
            {product.description ? (
              <div className="mt-5 whitespace-pre-line leading-relaxed text-slate-600">
                {product.description}
              </div>
            ) : (
              <p className="mt-5 leading-relaxed text-slate-600">
                This product is designed for optical communication scenarios where stable transmission, compatibility and reliable deployment are required.
              </p>
            )}
          </section>

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold tracking-tight">Specifications</h2>
            {specEntries.length > 0 ? (
              <dl className="mt-5 divide-y divide-slate-100">
                {specEntries.map(([key, value]) => (
                  <div key={key} className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">{key}</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-800">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-5 text-sm text-slate-500">No specifications available.</p>
            )}
          </aside>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">Related Products</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">More from this category</h2>
              </div>
              <Link href="/products" className="hidden sm:inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900">
                View all <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedProducts.map((related) => (
                <Link
                  key={related.id}
                  href={`/products/${related.slug}`}
                  className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="aspect-square overflow-hidden bg-gradient-to-br from-slate-50 to-blue-50">
                    {related.image_url ? (
                      <img
                        src={getProductThumbnailUrl(related.image_url) ?? related.image_url}
                        alt={related.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : null}
                  </div>
                  <div className="p-5">
                    <h3 className="line-clamp-1 font-semibold group-hover:text-blue-700">{related.name}</h3>
                    {related.summary && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{related.summary}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10">
          <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700">
            <ArrowLeft size={16} />
            Back to Products
          </Link>
        </div>
      </main>
    </div>
  );
}