import type { Metadata } from "next";

import ProductCategoryManager from "@/components/admin/ProductCategoryManager";
import { getProductCategories } from "@/lib/cms-data";

export const metadata: Metadata = { title: "产品类目管理 - 后台" };

export default async function AdminProductCategoriesPage() {
  const categories = await getProductCategories();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">产品类目管理</h1>
        <p className="mt-2 text-sm text-gray-500">管理当前 BTON 产品目录使用的类目。</p>
      </div>
      <ProductCategoryManager categories={categories} />
    </div>
  );
}
