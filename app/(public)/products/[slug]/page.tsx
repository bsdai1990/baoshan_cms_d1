import { ArrowLeft, Phone } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicProductBySlug as getProductBySlug, getPublicProducts as getProducts } from "@/lib/public-data";
import { getProductThumbnailUrl } from "@/lib/product-image";

export const dynamicParams = false;
export const revalidate = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getProducts({ publishedOnly: true }).map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug, false);

  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: product.summary ?? undefined,
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug, true);

  if (!product) notFound();

  const relatedProducts = product.category_id
    ? await getProducts({
        categoryId: product.category_id,
        excludeId: product.id,
        publishedOnly: true,
        limit: 3,
      })
    : [];

  const specs = product.specifications as Record<string, string> | null;

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center space-x-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-blue-700">
              Home
            </Link>
            <span>/</span>
            <Link href="/products" className="hover:text-blue-700">
              Products
            </Link>
            {product.category && (
              <>
                <span>/</span>
                <Link
                  href={`/products?category=${product.category.slug}`}
                  className="hover:text-blue-700"
                >
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-gray-900 font-medium">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="aspect-square bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center overflow-hidden">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  width={600}
                  height={600}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-7xl text-blue-200">📡</div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            {product.category && (
              <Link
                href={`/products?category=${product.category.slug}`}
                className="text-sm text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full hover:bg-blue-100"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="text-2xl font-bold text-gray-900 mt-3 mb-4">
              {product.name}
            </h1>
            {product.summary && (
              <p className="text-gray-600 mb-6 leading-relaxed">{product.summary}</p>
            )}

            {specs && Object.keys(specs).length > 0 && (
              <div className="mb-6">
                <h2 className="font-semibold text-gray-900 mb-3">Specifications</h2>
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(specs).map(([key, value]) => (
                      <tr key={key} className="border-b">
                        <td className="py-2 pr-4 text-gray-500 w-1/3">{key}</td>
                        <td className="py-2 text-gray-900">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <Link
                href="/contact"
                className="flex-1 bg-blue-700 hover:bg-blue-800 text-white py-3 rounded-lg font-semibold text-center transition-colors flex items-center justify-center gap-2"
              >
                <Phone size={16} />
                Get Quote
              </Link>
              <Link
                href="/products"
                className="flex items-center gap-1 border border-gray-300 text-gray-700 hover:border-blue-700 hover:text-blue-700 px-4 py-3 rounded-lg transition-colors"
              >
                <ArrowLeft size={16} />
                Back to Products
              </Link>
            </div>
          </div>
        </div>

        {product.description && (
          <div className="bg-white rounded-lg shadow-sm p-6 mt-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Product Details</h2>
            <div className="prose text-gray-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </div>
          </div>
        )}

        {relatedProducts.length > 0 && (
          <div className="mt-10">
            <h2 className="text-xl font-bold text-gray-900 mb-5">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {relatedProducts.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/products/${rp.slug}`}
                  className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow group"
                >
                  <div className="aspect-square bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center overflow-hidden">
                    {rp.image_url ? (
                      <Image
                        src={getProductThumbnailUrl(rp.image_url) ?? rp.image_url}
                        alt={rp.name}
                        width={300}
                        height={300}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-3xl text-blue-200">📡</div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-gray-900 text-sm group-hover:text-blue-700">
                      {rp.name}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


