"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";

import { requestAdmin } from "@/lib/admin-api";
import type { ProductCategory } from "@/types";

type FormState = {
  name: string;
  slug: string;
  description: string;
  sort_order: number;
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const emptyForm: FormState = {
  name: "",
  slug: "",
  description: "",
  sort_order: 0,
};

export default function ProductCategoryManager({ categories }: { categories: ProductCategory[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)),
    [categories]
  );

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  };

  const startEdit = (category: ProductCategory) => {
    setEditingId(category.id);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      sort_order: category.sort_order ?? 0,
    });
    setError(null);
  };

  const updateField = (name: keyof FormState, value: string) => {
    setForm((previous) => ({
      ...previous,
      [name]: name === "sort_order" ? Number(value) : value,
      ...(name === "name" && !editingId && !previous.slug ? { slug: slugify(value) } : {}),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        sort_order: Number(form.sort_order || 0),
      };

      await requestAdmin(editingId ? `/api/admin/product-categories/${editingId}` : "/api/admin/product-categories", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      resetForm();
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "保存类目失败");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (category: ProductCategory) => {
    if (!confirm(`确定要删除类目“${category.name}”吗？该类目下产品会变为未分类。`)) return;

    setLoading(true);
    setError(null);
    try {
      await requestAdmin(`/api/admin/product-categories/${category.id}`, { method: "DELETE" });
      if (editingId === category.id) resetForm();
      router.refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "删除类目失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <form onSubmit={handleSubmit} className="rounded-lg bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">{editingId ? "编辑类目" : "新增类目"}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
              <X size={14} /> 取消编辑
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">类目名称</label>
            <input
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">URL Slug</label>
            <input
              value={form.slug}
              onChange={(event) => updateField("slug", event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">类目描述</label>
            <textarea
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              rows={4}
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">排序</label>
            <input
              type="number"
              value={form.sort_order}
              onChange={(event) => updateField("sort_order", event.target.value)}
              min={0}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400"
        >
          <Plus size={16} /> {loading ? "保存中..." : editingId ? "保存修改" : "新增类目"}
        </button>
      </form>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold text-gray-900">产品类目</h2>
          <p className="mt-1 text-sm text-gray-500">当前前台产品目录使用 BTON 类目表。</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">类目名称</th>
                <th className="px-4 py-3 font-medium">Slug</th>
                <th className="px-4 py-3 font-medium">排序</th>
                <th className="px-4 py-3 font-medium">描述</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-gray-400">暂无产品类目</td>
                </tr>
              ) : (
                sortedCategories.map((category) => (
                  <tr key={category.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{category.name}</td>
                    <td className="px-4 py-3 text-gray-500">{category.slug}</td>
                    <td className="px-4 py-3 text-gray-500">{category.sort_order}</td>
                    <td className="max-w-md px-4 py-3 text-gray-500">
                      <span className="line-clamp-2">{category.description ?? "-"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => startEdit(category)} className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                          <Pencil size={13} /> 编辑
                        </button>
                        <button type="button" onClick={() => handleDelete(category)} className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                          <Trash2 size={13} /> 删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
