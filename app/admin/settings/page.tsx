import type { Metadata } from "next";

import AdminAccountForm from "@/components/admin/AdminAccountForm";
import SettingsForm from "@/components/admin/SettingsForm";
import { getCurrentAdminSession } from "@/lib/admin-auth";
import { getAdminAccount, getSiteSettings } from "@/lib/cms-data";

export const metadata: Metadata = { title: "网站设置 - 后台" };

export default async function AdminSettingsPage() {
  const session = await getCurrentAdminSession();
  const [settings, account] = await Promise.all([
    getSiteSettings(),
    session ? getAdminAccount(session.email) : null,
  ]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">网站设置</h1>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">站点信息</h2>
          <SettingsForm settings={settings} />
        </section>

        <section className="rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">管理员账号</h2>
          {account ? (
            <AdminAccountForm account={account} />
          ) : (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              当前登录账号不存在，请重新登录后再试。
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
