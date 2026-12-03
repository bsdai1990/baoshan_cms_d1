"use client";

import { CheckCircle, Save } from "lucide-react";
import { useState } from "react";

import { requestAdmin } from "@/lib/admin-api";
import type { SiteSetting } from "@/types";

const labelMap: Record<string, string> = {
  site_name: "网站名称",
  site_tagline: "网站标语",
  company_name: "公司名称",
  company_address: "公司地址",
  company_phone: "联系电话",
  company_email: "联系邮箱",
  icp_number: "备案号",
  about_content: "关于我们内容",
  footer_description: "页脚描述",
  wechat_qrcode: "微信二维码",
};

export default function SettingsForm({ settings }: { settings: SiteSetting[] }) {
  const [values, setValues] = useState(
    settings.reduce(
      (accumulator, setting) => ({ ...accumulator, [setting.key]: setting.value ?? "" }),
      {} as Record<string, string>
    )
  );
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (key: string, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await requestAdmin("/api/admin/site-settings", {
        method: "PUT",
        body: JSON.stringify({
          values: Object.fromEntries(settings.map((setting) => [setting.key, values[setting.key] || null])),
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "保存失败，请稍后重试");
    }

    setLoading(false);
  };

  const displayOrder = [
    "site_name",
    "site_tagline",
    "company_name",
    "company_address",
    "company_phone",
    "company_email",
    "icp_number",
    "about_content",
    "footer_description",
    "wechat_qrcode",
  ];

  const orderedSettings = [
    ...displayOrder.map((key) => settings.find((setting) => setting.key === key)).filter(Boolean),
    ...settings.filter((setting) => !displayOrder.includes(setting.key)),
  ] as SiteSetting[];

  const isTextarea = (key: string) => ["about_content", "footer_description"].includes(key);

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {orderedSettings.map((setting) => (
        <div key={setting.key}>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {labelMap[setting.key] ?? setting.key}
          </label>
          {isTextarea(setting.key) ? (
            <textarea
              value={values[setting.key] ?? ""}
              onChange={(event) => handleChange(setting.key, event.target.value)}
              rows={3}
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          ) : (
            <input
              type="text"
              value={values[setting.key] ?? ""}
              onChange={(event) => handleChange(setting.key, event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
        </div>
      ))}

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400"
      >
        {saved ? (
          <>
            <CheckCircle size={16} className="text-green-300" />
            已保存
          </>
        ) : (
          <>
            <Save size={16} />
            {loading ? "保存中..." : "保存设置"}
          </>
        )}
      </button>
    </form>
  );
}
