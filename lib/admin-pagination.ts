export const ADMIN_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export const DEFAULT_ADMIN_PAGE_SIZE = 20;

type SearchParamValue = string | string[] | undefined;

function firstValue(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseAdminPagination(searchParams?: Record<string, SearchParamValue>) {
  const rawPage = Number(firstValue(searchParams?.page));
  const rawPageSize = Number(firstValue(searchParams?.pageSize));
  const pageSize = ADMIN_PAGE_SIZE_OPTIONS.includes(rawPageSize as (typeof ADMIN_PAGE_SIZE_OPTIONS)[number])
    ? rawPageSize
    : DEFAULT_ADMIN_PAGE_SIZE;

  return {
    page: Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1,
    pageSize,
  };
}

export function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    total,
    totalPages,
    currentPage,
    pageSize,
    start,
    end: Math.min(start + pageSize, total),
  };
}
