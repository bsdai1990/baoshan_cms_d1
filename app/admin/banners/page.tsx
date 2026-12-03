import type { Metadata } from "next";

import AdminPagination from "@/components/admin/AdminPagination";
import BannerManager from "@/components/admin/BannerManager";
import { parseAdminPagination, paginateItems } from "@/lib/admin-pagination";
import { getBanners } from "@/lib/cms-data";

type AdminBannersPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: "横幅管理 - 后台" };

export default async function AdminBannersPage({ searchParams }: AdminBannersPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const { page, pageSize } = parseAdminPagination(params);
  const banners = await getBanners();
  const pagination = paginateItems(banners, page, pageSize);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">横幅管理</h1>
      <BannerManager initialBanners={pagination.items} totalCount={pagination.total} />
      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <AdminPagination
          basePath="/admin/banners"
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
