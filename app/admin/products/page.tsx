import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import DeleteButton from "@/components/admin/DeleteButton";
import AdminPagination from "@/components/admin/AdminPagination";
import { parseAdminPagination, paginateItems } from "@/lib/admin-pagination";
import { getProductCategories, getProducts } from "@/lib/cms-data";

type AdminProductsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: "产品管理 - 后台" };

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const { page, pageSize } = parseAdminPagination(params);
  const [categories, products] = await Promise.all([
    getProductCategories(),
    getProducts({ includeImages: false }),
  ]);
  const pagination = paginateItems(products, page, pageSize);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">产品管理</h1>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
        >
          <Plus size={16} /> 添加产品
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">产品名称</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">分类</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">状态</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">推荐</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pagination.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    暂无产品。
                    <Link href="/admin/products/new" className="text-blue-600">
                      添加一条
                    </Link>
                  </td>
                </tr>
              ) : (
                pagination.items.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{product.name}</div>
                      <div className="text-xs text-gray-400">{product.slug}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{product.category?.name ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                          product.is_published ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {product.is_published ? "已发布" : "草稿"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs ${product.is_featured ? "text-orange-600" : "text-gray-400"}`}>
                        {product.is_featured ? "推荐" : "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
                        >
                          <Pencil size={13} /> 编辑
                        </Link>
                        <DeleteButton id={product.id} table="products" />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination
          basePath="/admin/products"
          total={pagination.total}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          start={pagination.start}
          end={pagination.end}
        />
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">产品分类</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <div key={category.id} className="rounded-lg bg-white p-3 text-center shadow-sm">
              <div className="text-sm font-medium text-gray-900">{category.name}</div>
              <div className="mt-0.5 text-xs text-gray-400">
                {products.filter((product) => product.category?.slug === category.slug).length} 个产品
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
