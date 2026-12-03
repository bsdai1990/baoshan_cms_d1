"use client";

import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { requestAdmin } from "@/lib/admin-api";
import type { Banner } from "@/types";

type BannerForm = Omit<Banner, "id" | "created_at" | "updated_at">;

const emptyForm: BannerForm = {
  title: "",
  subtitle: "",
  image_url: "",
  link_url: "",
  link_text: "",
  sort_order: 0,
  is_active: true,
};

export default function BannerManager({ initialBanners, totalCount }: { initialBanners: Banner[]; totalCount: number }) {
  const [banners, setBanners] = useState(initialBanners);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BannerForm>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleEdit = (banner: Banner) => {
    setEditingId(banner.id);
    setFormData({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      image_url: banner.image_url,
      link_url: banner.link_url ?? "",
      link_text: banner.link_text ?? "",
      sort_order: banner.sort_order,
      is_active: banner.is_active,
    });
    setShowForm(true);
    setError(null);
  };

  const handleNew = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(true);
    setError(null);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    setFormData((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  };

  const refreshList = async () => router.refresh();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      title: formData.title,
      subtitle: formData.subtitle || null,
      image_url: formData.image_url,
      link_url: formData.link_url || null,
      link_text: formData.link_text || null,
      sort_order: Number(formData.sort_order),
      is_active: formData.is_active,
    };

    try {
      const response = await requestAdmin<{ data: Banner }>(
        editingId ? `/api/admin/banners/${editingId}` : "/api/admin/banners",
        { method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload) }
      );

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);
      setBanners((previous) => {
        if (!response.data) return previous;
        const next = editingId
          ? previous.map((banner) => (banner.id === editingId ? response.data : banner))
          : [...previous, response.data];
        return next.sort((left, right) => left.sort_order - right.sort_order);
      });
      await refreshList();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "保存失败，请稍后重试");
      setLoading(false);
      return;
    }

    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个横幅吗？")) return;
    try {
      await requestAdmin(`/api/admin/banners/${id}`, { method: "DELETE" });
      setBanners((previous) => previous.filter((banner) => banner.id !== id));
      await refreshList();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "删除失败，请稍后重试");
    }
  };

  const handleToggleActive = async (banner: Banner) => {
    try {
      const response = await requestAdmin<{ data: Banner }>(`/api/admin/banners/${banner.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: banner.title,
          subtitle: banner.subtitle,
          image_url: banner.image_url,
          link_url: banner.link_url,
          link_text: banner.link_text,
          sort_order: banner.sort_order,
          is_active: !banner.is_active,
        }),
      });

      setBanners((previous) => previous.map((item) => (item.id === banner.id ? response.data : item)));
      await refreshList();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "状态更新失败，请稍后重试");
    }
  };

  return (
    <div>
      <div className="mb-6 overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-4">
          <span className="font-medium text-gray-900">共 {totalCount} 个横幅</span>
          <button
            onClick={handleNew}
            className="flex items-center gap-2 rounded bg-blue-700 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
          >
            <Plus size={15} /> 添加横幅
          </button>
        </div>
        {banners.length === 0 ? (
          <div className="py-10 text-center text-gray-400">暂无横幅，点击“添加横幅”创建一条。</div>
        ) : (
          <div className="divide-y">
            {banners.map((banner) => (
              <div key={banner.id} className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded bg-gradient-to-r from-blue-200 to-cyan-200 text-xs text-blue-500">
                  {banner.image_url && !banner.image_url.startsWith("/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={banner.image_url} alt={banner.title} className="h-full w-full object-cover" />
                  ) : (
                    "图片"
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-900">{banner.title}</div>
                  {banner.subtitle && <div className="truncate text-xs text-gray-400">{banner.subtitle}</div>}
                  <div className="text-xs text-gray-400">排序：{banner.sort_order}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(banner)}
                    className={`rounded p-1.5 ${banner.is_active ? "text-green-600 hover:bg-green-50" : "text-gray-400 hover:bg-gray-100"}`}
                    title={banner.is_active ? "禁用" : "启用"}
                  >
                    {banner.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button onClick={() => handleEdit(banner)} className="rounded p-1.5 text-blue-600 hover:bg-blue-50" title="编辑">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => handleDelete(banner.id)} className="rounded p-1.5 text-red-500 hover:bg-red-50" title="删除">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="max-w-2xl rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900">{editingId ? "编辑横幅" : "添加横幅"}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">标题 <span className="text-red-500">*</span></label>
              <input type="text" name="title" value={formData.title} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">副标题</label>
              <input type="text" name="subtitle" value={formData.subtitle ?? ""} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">图片地址 <span className="text-red-500">*</span></label>
              <input type="text" name="image_url" value={formData.image_url} onChange={handleChange} required placeholder="/images/banner.jpg or https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">链接地址</label>
                <input type="text" name="link_url" value={formData.link_url ?? ""} onChange={handleChange} placeholder="/products" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">按钮文字</label>
                <input type="text" name="link_text" value={formData.link_text ?? ""} onChange={handleChange} placeholder="View Products" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 items-center gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">排序</label>
                <input type="number" name="sort_order" value={formData.sort_order} onChange={handleChange} min={0} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <label className="mt-6 flex cursor-pointer items-center gap-2">
                <input type="checkbox" name="is_active" checked={formData.is_active} onChange={handleChange} className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-700">启用</span>
              </label>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="rounded-lg bg-blue-700 px-5 py-2 font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400">
                {loading ? "保存中..." : editingId ? "保存修改" : "创建横幅"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-gray-300 px-5 py-2 text-gray-700 transition-colors hover:bg-gray-50">
                取消
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
