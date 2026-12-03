import { format } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import DeleteButton from "@/components/admin/DeleteButton";
import AdminPagination from "@/components/admin/AdminPagination";
import { parseAdminPagination, paginateItems } from "@/lib/admin-pagination";
import { getArticles } from "@/lib/cms-data";

type AdminNewsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: "新闻管理 - 后台" };

export default async function AdminNewsPage({ searchParams }: AdminNewsPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const { page, pageSize } = parseAdminPagination(params);
  const allArticles = await getArticles();
  const pagination = paginateItems(allArticles, page, pageSize);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">新闻管理</h1>
        <Link
          href="/admin/news/new"
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
        >
          <Plus size={16} /> 新建文章
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">标题</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">状态</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">推荐</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">发布时间</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pagination.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">
                    暂无文章。
                    <Link href="/admin/news/new" className="text-blue-600">
                      添加一条
                    </Link>
                  </td>
                </tr>
              ) : (
                pagination.items.map((article) => (
                  <tr key={article.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="line-clamp-1 max-w-md font-medium text-gray-900">{article.title}</div>
                      <div className="text-xs text-gray-400">{article.slug}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                          article.is_published ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {article.is_published ? "已发布" : "草稿"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs ${article.is_featured ? "text-orange-600" : "text-gray-400"}`}>
                        {article.is_featured ? "推荐" : "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {article.published_at ? format(new Date(article.published_at), "yyyy-MM-dd", { locale: enUS }) : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/news/${article.id}/edit`}
                          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
                        >
                          <Pencil size={13} /> 编辑
                        </Link>
                        <DeleteButton id={article.id} table="articles" />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination
          basePath="/admin/news"
          total={pagination.total}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          start={pagination.start}
          end={pagination.end}
        />
      </div>
    </div>
  );
}
