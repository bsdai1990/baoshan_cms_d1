import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Globe2, MousePointerClick, Search, UsersRound } from "lucide-react";

import { getTrafficAnalytics } from "@/lib/cms-data";

export const metadata: Metadata = { title: "流量统计 - 后台" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

const rangeOptions = [
  { label: "今天", value: 1 },
  { label: "近 7 天", value: 7 },
  { label: "近 30 天", value: 30 },
  { label: "近 90 天", value: 90 },
  { label: "近 180 天", value: 180 },
  { label: "近 365 天", value: 365 },
];

const sourceLabels: Record<string, string> = {
  direct: "直接访问",
  search: "搜索引擎",
  referral: "外部链接",
  social: "社交媒体",
  internal: "站内跳转",
};

const moduleLabels: Record<string, string> = {
  home: "首页",
  products: "产品列表",
  product_detail: "产品详情",
  news: "新闻列表",
  news_detail: "新闻详情",
  about: "关于我们",
  contact: "联系页面",
  other: "其他页面",
};

type Props = {
  searchParams?: Promise<{ days?: string }>;
};

function percent(value: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((value / total) * 100)}%`;
}

function MetricCard({ label, value, icon: Icon, hint }: { label: string; value: number | string; icon: typeof BarChart3; hint?: string }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-500">{label}</div>
          <div className="mt-2 text-3xl font-bold text-gray-900">{value}</div>
          {hint && <div className="mt-1 text-xs text-gray-400">{hint}</div>}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function RankingTable({
  title,
  rows,
  labelKey,
  total,
}: {
  title: string;
  rows: Array<Record<string, unknown> & { views: number; visitors: number }>;
  labelKey: string;
  total: number;
}) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-gray-900">{title}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-2 font-medium">名称</th>
              <th className="py-2 text-right font-medium">访问量</th>
              <th className="py-2 text-right font-medium">访客数</th>
              <th className="py-2 text-right font-medium">占比</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-gray-400">暂无数据</td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`${String(row[labelKey])}-${index}`} className="border-b last:border-0">
                  <td className="max-w-[260px] truncate py-3 text-gray-800">{String(row[labelKey] ?? "未知")}</td>
                  <td className="py-3 text-right font-semibold text-gray-900">{row.views}</td>
                  <td className="py-3 text-right text-gray-600">{row.visitors}</td>
                  <td className="py-3 text-right text-gray-500">{percent(row.views, total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: Props) {
  const params = (await searchParams) ?? {};
  const days = Number(params.days ?? 30);
  const analytics = await getTrafficAnalytics(days);
  const updatedAt = new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" });

  const moduleRows = analytics.modules.map((row) => ({ ...row, pageType: moduleLabels[row.pageType] ?? row.pageType }));
  const sourceRows = analytics.sources.map((row) => ({ ...row, sourceType: sourceLabels[row.sourceType] ?? row.sourceType }));
  const topDay = analytics.daily.reduce((max, row) => Math.max(max, row.views), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">流量统计</h1>
          <p className="mt-1 text-sm text-gray-500">统计网站访问来源、国家、模块和具体产品访问情况。</p>
          <p className="mt-1 text-xs text-gray-400">最后刷新：{updatedAt}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {rangeOptions.map((option) => (
            <Link
              key={option.value}
              href={`/admin/analytics?days=${option.value}`}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                analytics.days === option.value ? "bg-blue-700 text-white" : "bg-white text-gray-600 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="总访问量" value={analytics.totalViews} icon={MousePointerClick} hint={`近 ${analytics.days} 天`} />
        <MetricCard label="独立访客" value={analytics.uniqueVisitors} icon={UsersRound} hint="按 IP + 浏览器匿名统计" />
        <MetricCard label="搜索入口访问" value={analytics.sources.find((row) => row.sourceType === "search")?.views ?? 0} icon={Search} />
        <MetricCard label="访问国家/地区" value={analytics.countries.length} icon={Globe2} />
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-gray-900">每日趋势</h2>
        <div className="mt-5 flex h-44 items-end gap-2 overflow-x-auto border-b border-gray-100 pb-2">
          {analytics.daily.length === 0 ? (
            <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">暂无数据</div>
          ) : (
            analytics.daily.map((row) => (
              <div key={row.date} className="flex min-w-10 flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className="w-7 rounded-t-lg bg-blue-600"
                    style={{ height: `${Math.max(8, Math.round((row.views / Math.max(1, topDay)) * 130))}px` }}
                    title={`${row.date}: ${row.views} 次访问`}
                  />
                </div>
                <div className="text-[10px] text-gray-400">{row.date.slice(5)}</div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <RankingTable title="来源类型" rows={sourceRows} labelKey="sourceType" total={analytics.totalViews} />
        <RankingTable title="搜索引擎入口" rows={analytics.searchEngines} labelKey="searchEngine" total={analytics.totalViews} />
        <RankingTable title="国家/地区" rows={analytics.countries} labelKey="country" total={analytics.totalViews} />
        <RankingTable title="模块访问" rows={moduleRows} labelKey="pageType" total={analytics.totalViews} />
      </div>

      <RankingTable title="具体产品访问排行" rows={analytics.topProducts} labelKey="name" total={analytics.totalViews} />
    </div>
  );
}
