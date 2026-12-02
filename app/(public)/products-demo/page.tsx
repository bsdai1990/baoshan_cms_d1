import { Suspense } from "react";
import type { Metadata } from "next";

import ProductListDemoClient from "@/components/public/ProductListDemoClient";
import {
  getPublicProductCategories,
  getPublicProducts,
} from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Products Demo",
  description:
    "A modern product catalog page concept for optical communication products.",
};

export const revalidate = false;

export default function ProductsDemoPage() {
  const categories = getPublicProductCategories();
  const products = getPublicProducts({ publishedOnly: true });

  return (
    <Suspense fallback={null}>
      <ProductListDemoClient categories={categories} products={products} />
    </Suspense>
  );
}
