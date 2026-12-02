import { Suspense } from "react";
import type { Metadata } from "next";

import ProductListDemoClient from "@/components/public/ProductListDemoClient";
import {
  getPublicProductCategories as getProductCategories,
  getPublicProducts as getProducts,
} from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore our full range of optical communication products, including optical transceivers, AOC cables, DAC cables and related network solutions.",
};

export const revalidate = false;

export default function ProductsPage() {
  const categories = getProductCategories();
  const products = getProducts({ publishedOnly: true });

  return (
    <Suspense fallback={null}>
      <ProductListDemoClient categories={categories} products={products} basePath="/products" />
    </Suspense>
  );
}
