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
  contact_wechat_whatsapp: "WeChat / WhatsApp",
  company_email: "联系邮箱",
  icp_number: "备案号",
  about_content: "关于我们内容",
  footer_description: "页脚描述",
  wechat_qrcode: "微信二维码",
};

const t = {
  readFail: "读取图片失败",
  formatFail: "图片格式不支持",
  uploadFail: "二维码上传失败",
  uploading: "正在压缩并添加二维码...",
  saveFail: "保存失败，请稍后重试",
  saved: "已保存",
  saving: "保存中...",
  save: "保存设置",
  qrHelp: "可以粘贴二维码图片地址，也可以上传本地图片。上传后会自动压缩并填入设置值。",
  qrPlaceholder: "/uploads/wechat-qrcode.webp 或 https://...",
  noQr: "还没有设置微信二维码",
  removeQr: "移除二维码",
};

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(t.readFail));
    reader.readAsDataURL(file);
  });
}

async function compressImage(file: File) {
  const source = await readFileAsDataUrl(file);
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(t.formatFail));
    img.src = source;
  });

  const maxSize = 720;
  const ratio = Math.min(1, maxSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return source;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  try {
    return canvas.toDataURL("image/webp", 0.82);
  } catch {
    return canvas.toDataURL("image/jpeg", 0.86);
  }
}

export default function SettingsForm({ settings }: { settings: SiteSetting[] }) {
  const [values, setValues] = useState(
    settings.reduce(
      (accumulator, setting) => ({ ...accumulator, [setting.key]: setting.value ?? "" }),
      {} as Record<string, string>
    )
  );
  const [uploadingQr, setUploadingQr] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (key: string, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  };

  const handleQrFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = Array.from(event.target.files ?? []).find((item) => item.type.startsWith("image/"));
    if (!file) return;

    setUploadingQr(true);
    setError(null);
    try {
      const qrcode = await compressImage(file);
      handleChange("wechat_qrcode", qrcode);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t.uploadFail);
    } finally {
      setUploadingQr(false);
      event.target.value = "";
    }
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
      setError(saveError instanceof Error ? saveError.message : t.saveFail);
    }

    setLoading(false);
  };

  const displayOrder = [
    "site_name",
    "site_tagline",
    "company_name",
    "company_address",
    "company_phone",
    "contact_wechat_whatsapp",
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

          {setting.key === "wechat_qrcode" ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-4">
              <p className="text-xs text-gray-500">{t.qrHelp}</p>
              <input
                type="text"
                value={values[setting.key] ?? ""}
                onChange={(event) => handleChange(setting.key, event.target.value)}
                placeholder={t.qrPlaceholder}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrFile}
                  className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                />
                {uploadingQr && <p className="mt-2 text-xs text-blue-700">{t.uploading}</p>}
              </div>
              {values.wechat_qrcode ? (
                <div className="inline-block rounded-lg border border-gray-200 bg-white p-3">
                  <img src={values.wechat_qrcode} alt="微信二维码" className="h-40 w-40 rounded-md object-contain" />
                  <button
                    type="button"
                    onClick={() => handleChange("wechat_qrcode", "")}
                    className="mt-2 block w-full text-center text-xs font-medium text-red-600 hover:underline"
                  >
                    {t.removeQr}
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white p-5 text-center text-sm text-gray-500">
                  {t.noQr}
                </div>
              )}
            </div>
          ) : isTextarea(setting.key) ? (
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
        disabled={loading || uploadingQr}
        className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400"
      >
        {saved ? (
          <>
            <CheckCircle size={16} className="text-green-300" />
            {t.saved}
          </>
        ) : (
          <>
            <Save size={16} />
            {loading ? t.saving : t.save}
          </>
        )}
      </button>
    </form>
  );
}
