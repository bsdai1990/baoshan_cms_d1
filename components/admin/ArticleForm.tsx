"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { requestAdmin } from "@/lib/admin-api";
import type { Article } from "@/types";

const t = {
  readFail: "读取图片失败",
  formatFail: "图片格式不支持",
  uploadFail: "图片上传失败",
  saveFail: "保存失败，请稍后重试。",
  title: "文章标题",
  slug: "URL Slug",
  summary: "摘要",
  summaryPlaceholder: "文章简短摘要...",
  content: "正文内容",
  contentPlaceholder: "支持基础 Markdown，例如：## 标题、**加粗**、列表",
  markdownHelp: "支持格式：# 标题、## 小标题、**加粗**、无序列表、1. 有序列表",
  coverImage: "封面图片",
  coverImageUrl: "封面图片地址",
  coverImagePlaceholder: "/uploads/news/example.webp 或 https://...",
  uploadCover: "上传封面图片",
  uploading: "正在压缩并添加图片...",
  noCover: "还没有设置封面图片",
  removeCover: "移除封面",
  publishTime: "发布时间",
  featured: "推荐",
  published: "已发布",
  saving: "保存中...",
  saveEdit: "保存修改",
  create: "创建文章",
  cancel: "取消",
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "")
    .replace(/--+/g, "-")
    .slice(0, 80);
}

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

  const maxSize = 1200;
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

export default function ArticleForm({ article }: { article?: Article }) {
  const isEdit = !!article;
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: article?.title ?? "",
    slug: article?.slug ?? "",
    summary: article?.summary ?? "",
    content: article?.content ?? "",
    cover_image_url: article?.cover_image_url ?? "",
    is_featured: article?.is_featured ?? false,
    is_published: article?.is_published ?? true,
    published_at: article?.published_at
      ? new Date(article.published_at).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = event.target;
    const checked =
      type === "checkbox" ? (event.target as HTMLInputElement).checked : undefined;
    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "title" && !isEdit ? { slug: slugify(value) } : {}),
    }));
  };

  const handleCoverImageFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = Array.from(event.target.files ?? []).find((item) =>
      item.type.startsWith("image/")
    );
    if (!file) return;

    setUploadingImage(true);
    setError(null);
    try {
      const uploadedUrl = await compressImage(file);
      setFormData((previous) => ({ ...previous, cover_image_url: uploadedUrl }));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t.uploadFail);
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      title: formData.title,
      slug: formData.slug,
      summary: formData.summary || null,
      content: formData.content || null,
      cover_image_url: formData.cover_image_url || null,
      is_featured: formData.is_featured,
      is_published: formData.is_published,
      published_at: formData.published_at
        ? new Date(formData.published_at).toISOString()
        : null,
    };

    try {
      await requestAdmin(
        isEdit ? `/api/admin/articles/${article.id}` : "/api/admin/articles",
        {
          method: isEdit ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        }
      );
      router.push("/admin/news");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t.saveFail);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t.title} <span className="text-red-500">*</span>
        </label>
        <input type="text" name="title" value={formData.title} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t.slug} <span className="text-red-500">*</span>
        </label>
        <input type="text" name="slug" value={formData.slug} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t.summary}</label>
        <textarea name="summary" value={formData.summary} onChange={handleChange} rows={2} placeholder={t.summaryPlaceholder} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t.content}</label>
        <textarea name="content" value={formData.content} onChange={handleChange} rows={14} placeholder={t.contentPlaceholder} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y font-mono" />
        <p className="text-xs text-gray-400 mt-1">{t.markdownHelp}</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t.coverImage}</label>
          <p className="text-xs text-gray-500">可以粘贴图片地址，也可以上传本地图片。上传后会自动压缩并填入封面图片地址。</p>
        </div>

        <input type="text" name="cover_image_url" value={formData.cover_image_url} onChange={handleChange} placeholder={t.coverImagePlaceholder} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />

        <div>
          <input type="file" accept="image/*" onChange={handleCoverImageFile} className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />
          {uploadingImage && <p className="mt-2 text-xs text-blue-700">{t.uploading}</p>}
        </div>

        {formData.cover_image_url ? (
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="overflow-hidden rounded-md bg-gray-100">
              <img src={formData.cover_image_url} alt={t.coverImage} className="max-h-72 w-full object-contain" />
            </div>
            <div className="mt-2 flex justify-end">
              <button type="button" onClick={() => setFormData((previous) => ({ ...previous, cover_image_url: "" }))} className="text-xs font-medium text-red-600 hover:underline">
                {t.removeCover}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-5 text-center text-sm text-gray-500">{t.noCover}</div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{t.publishTime}</label>
        <input type="datetime-local" name="published_at" value={formData.published_at} onChange={handleChange} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="is_featured" checked={formData.is_featured} onChange={handleChange} className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-gray-700">{t.featured}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="is_published" checked={formData.is_published} onChange={handleChange} className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-gray-700">{t.published}</span>
        </label>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading || uploadingImage} className="bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold px-6 py-2 rounded-lg transition-colors">
          {loading ? t.saving : isEdit ? t.saveEdit : t.create}
        </button>
        <button type="button" onClick={() => router.push("/admin/news")} className="border border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-lg transition-colors">
          {t.cancel}
        </button>
      </div>
    </form>
  );
}
