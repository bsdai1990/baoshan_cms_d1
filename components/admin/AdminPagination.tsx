import Link from "next/link";

import { ADMIN_PAGE_SIZE_OPTIONS } from "@/lib/admin-pagination";

type PaginationQuery = Record<string, string | number | null | undefined>;

function pageHref(basePath: string, page: number, pageSize: number, query?: PaginationQuery) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    params.set(key, String(value));
  });

  return `${basePath}?${params.toString()}`;
}

export default function AdminPagination({
  basePath,
  total,
  currentPage,
  totalPages,
  pageSize,
  start,
  end,
  query,
}: {
  basePath: string;
  total: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  start: number;
  end: number;
  query?: PaginationQuery;
}) {
  const hiddenQueryEntries = Object.entries(query ?? {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== ""
  );

  return (
    <div className="flex flex-col gap-3 border-t bg-gray-50 px-4 py-3 text-sm text-gray-600 md:flex-row md:items-center md:justify-between">
      <div>
        共 <span className="font-medium text-gray-900">{total}</span> 条，当前显示{" "}
        <span className="font-medium text-gray-900">{total === 0 ? 0 : start + 1}</span> -{" "}
        <span className="font-medium text-gray-900">{end}</span> 条
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form action={basePath} className="flex items-center gap-2">
          <input type="hidden" name="page" value="1" />
          {hiddenQueryEntries.map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={String(value)} />
          ))}
          <label htmlFor={`${basePath}-page-size`} className="text-gray-500">
            每页
          </label>
          <select
            id={`${basePath}-page-size`}
            name="pageSize"
            defaultValue={pageSize}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {ADMIN_PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} 条
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-md border border-gray-300 bg-white px-2 py-1 text-gray-700 hover:bg-gray-100">
            应用
          </button>
        </form>

        <div className="flex items-center gap-2">
          <Link
            href={pageHref(basePath, Math.max(1, currentPage - 1), pageSize, query)}
            aria-disabled={currentPage <= 1}
            className={`rounded-md border px-3 py-1 ${
              currentPage <= 1
                ? "pointer-events-none border-gray-200 bg-gray-100 text-gray-400"
                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            上一页
          </Link>
          <span className="text-gray-500">
            第 <span className="font-medium text-gray-900">{currentPage}</span> / {totalPages} 页
          </span>
          <Link
            href={pageHref(basePath, Math.min(totalPages, currentPage + 1), pageSize, query)}
            aria-disabled={currentPage >= totalPages}
            className={`rounded-md border px-3 py-1 ${
              currentPage >= totalPages
                ? "pointer-events-none border-gray-200 bg-gray-100 text-gray-400"
                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            下一页
          </Link>
        </div>
      </div>
    </div>
  );
}
