import type { Metadata } from "next";

import SnapshotTriggerButton from "@/components/admin/SnapshotTriggerButton";
import { publicDataGeneratedAt } from "@/lib/public-data";

export const metadata: Metadata = { title: "静态快照 - 后台" };

export default function SnapshotPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">静态快照</h1>

      <div className="max-w-3xl space-y-6 rounded-lg bg-white p-6 shadow-sm">
        <div>
          <h2 className="mb-2 font-semibold text-gray-900">生成前台静态快照</h2>
          <p className="text-sm leading-relaxed text-gray-500">
            前台页面使用静态快照提升访问速度。添加或修改产品、文章、横幅、导航或网站设置后，请点击下面按钮重新生成前台数据快照并部署最新页面。
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
          当前打包快照时间：<span className="font-medium text-gray-900">{publicDataGeneratedAt}</span>
        </div>

        <SnapshotTriggerButton />

        <div className="border-t pt-4 text-xs leading-relaxed text-gray-400">
          此操作会触发 GitHub Actions，通常需要几分钟完成。首次使用前，需要在 Cloudflare Worker 配置 GITHUB_ACTIONS_TOKEN，并在 GitHub 仓库配置 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID。
        </div>
      </div>
    </div>
  );
}
