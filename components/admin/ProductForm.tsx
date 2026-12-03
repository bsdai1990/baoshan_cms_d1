"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { requestAdmin } from "@/lib/admin-api";
import type { Product, ProductCategory } from "@/types";

const t = {
  readFail: "\u8bfb\u53d6\u56fe\u7247\u5931\u8d25",
  formatFail: "\u56fe\u7247\u683c\u5f0f\u4e0d\u652f\u6301",
  uploadFail: "\u56fe\u7247\u4e0a\u4f20\u5931\u8d25",
  specJsonFail: "\u89c4\u683c\u53c2\u6570 JSON \u683c\u5f0f\u4e0d\u6b63\u786e\uff0c\u8bf7\u8f93\u5165\u6709\u6548 JSON\u3002",
  saveFail: "\u4fdd\u5b58\u5931\u8d25\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002",
  productName: "\u4ea7\u54c1\u540d\u79f0",
  category: "\u4ea7\u54c1\u5206\u7c7b",
  noCategory: "-- \u4e0d\u9009\u62e9\u5206\u7c7b --",
  summary: "\u6458\u8981",
  summaryPlaceholder: "\u4ea7\u54c1\u7b80\u77ed\u63cf\u8ff0",
  description: "\u4ea7\u54c1\u8be6\u60c5",
  images: "\u4ea7\u54c1\u56fe\u7247\uff08\u652f\u6301\u591a\u5f20\uff09",
  imagesHelp: "\u7b2c\u4e00\u5f20\u4e3a\u4e3b\u56fe\uff0c\u540e\u9762\u7684\u56fe\u7247\u4f1a\u663e\u793a\u5728\u8be6\u60c5\u9875\u4e3b\u56fe\u4e0b\u65b9\u7684\u5c0f\u56fe\u533a\u57df\u3002\u516c\u5171\u9875\u9762\u66f4\u65b0\u4ecd\u9700\u8981\u91cd\u65b0\u751f\u6210\u5feb\u7167\u5e76\u90e8\u7f72\u3002",
  imageUrlPlaceholder: "\u7c98\u8d34\u56fe\u7247\u5730\u5740\uff1b\u591a\u4e2a\u5730\u5740\u53ef\u6362\u884c\u6216\u7528\u9017\u53f7\u5206\u9694",
  addUrl: "\u6dfb\u52a0\u5730\u5740",
  compressing: "\u6b63\u5728\u538b\u7f29\u5e76\u6dfb\u52a0\u56fe\u7247...",
  noImages: "\u8fd8\u6ca1\u6709\u6dfb\u52a0\u4ea7\u54c1\u56fe\u7247",
  primary: "\u4e3b\u56fe",
  thumb: "\u5c0f\u56fe",
  setPrimary: "\u8bbe\u4e3a\u4e3b\u56fe",
  remove: "\u5220\u9664",
  specs: "\u89c4\u683c\u53c2\u6570\uff08JSON\uff09",
  sort: "\u6392\u5e8f",
  featured: "\u63a8\u8350\u4ea7\u54c1",
  published: "\u5df2\u53d1\u5e03",
  saving: "\u4fdd\u5b58\u4e2d...",
  saveEdit: "\u4fdd\u5b58\u4fee\u6539",
  create: "\u521b\u5efa\u4ea7\u54c1",
  cancel: "\u53d6\u6d88",
  productImage: "\u4ea7\u54c1\u56fe\u7247",
};

function slugify(text: string) {
  return text.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "").replace(/--+/g, "-");
}

function normalizeImageUrls(urls: Array<string | null | undefined>) {
  const seen = new Set<string>();
  return urls.map((url) => url?.trim()).filter((url): url is string => Boolean(url)).filter((url) => {
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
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

export default function ProductForm({ categories, product }: { categories: ProductCategory[]; product?: Product }) {
  const isEdit = !!product;
  const router = useRouter();
  const initialImages = useMemo(() => normalizeImageUrls([product?.image_url, ...(product?.image_urls ?? [])]), [product]);
  const [formData, setFormData] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    category_id: product?.category_id ?? "",
    summary: product?.summary ?? "",
    description: product?.description ?? "",
    specifications: product?.specifications ? JSON.stringify(product.specifications, null, 2) : "{\n}",
    is_featured: product?.is_featured ?? false,
    is_published: product?.is_published ?? true,
    sort_order: product?.sort_order ?? 0,
  });
  const [imageUrls, setImageUrls] = useState<string[]>(initialImages);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = event.target;
    const checked = type === "checkbox" ? (event.target as HTMLInputElement).checked : undefined;
    setFormData((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value, ...(name === "name" && !isEdit ? { slug: slugify(value) } : {}) }));
  };

  const addImageUrl = () => {
    const urls = normalizeImageUrls(newImageUrl.split(/\r?\n|,/));
    if (urls.length === 0) return;
    setImageUrls((previous) => normalizeImageUrls([...previous, ...urls]));
    setNewImageUrl("");
  };

  const removeImage = (imageUrl: string) => setImageUrls((previous) => previous.filter((url) => url !== imageUrl));
  const setAsPrimary = (imageUrl: string) => setImageUrls((previous) => [imageUrl, ...previous.filter((url) => url !== imageUrl)]);

  const handleImageFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) return;
    setUploadingImages(true);
    setError(null);
    try {
      const uploadedUrls = await Promise.all(files.map(compressImage));
      setImageUrls((previous) => normalizeImageUrls([...previous, ...uploadedUrls]));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t.uploadFail);
    } finally {
      setUploadingImages(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    let specs = null;
    try {
      specs = JSON.parse(formData.specifications);
    } catch {
      setError(t.specJsonFail);
      setLoading(false);
      return;
    }
    const normalizedImages = normalizeImageUrls(imageUrls);
    const payload = {
      name: formData.name,
      slug: formData.slug,
      category_id: formData.category_id || null,
      summary: formData.summary || null,
      description: formData.description || null,
      image_url: normalizedImages[0] ?? null,
      image_urls: normalizedImages,
      specifications: specs,
      is_featured: formData.is_featured,
      is_published: formData.is_published,
      sort_order: Number(formData.sort_order),
    };
    try {
      await requestAdmin(isEdit ? "/api/admin/products/" + product.id : "/api/admin/products", { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(payload) });
      router.push("/admin/products");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t.saveFail);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.productName} <span className="text-red-500">*</span></label><input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">URL Slug <span className="text-red-500">*</span></label><input type="text" name="slug" value={formData.slug} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
      </div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.category}</label><select name="category_id" value={formData.category_id} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"><option value="">{t.noCategory}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.summary}</label><input type="text" name="summary" value={formData.summary} onChange={handleChange} placeholder={t.summaryPlaceholder} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.description}</label><textarea name="description" value={formData.description} onChange={handleChange} rows={5} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y" /></div>
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-4">
        <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.images}</label><p className="text-xs text-gray-500">{t.imagesHelp}</p></div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]"><textarea value={newImageUrl} onChange={(event) => setNewImageUrl(event.target.value)} rows={2} placeholder={t.imageUrlPlaceholder} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y" /><button type="button" onClick={addImageUrl} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">{t.addUrl}</button></div>
        <div><input type="file" accept="image/*" multiple onChange={handleImageFiles} className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />{uploadingImages && <p className="mt-2 text-xs text-blue-700">{t.compressing}</p>}</div>
        {imageUrls.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{imageUrls.map((imageUrl, index) => <div key={imageUrl} className="rounded-lg border border-gray-200 bg-white p-2"><div className="aspect-square overflow-hidden rounded-md bg-gray-100"><img src={imageUrl} alt={t.productImage + " " + (index + 1)} className="h-full w-full object-cover" /></div><div className="mt-2 flex flex-wrap gap-2 text-xs"><span className={index === 0 ? "font-semibold text-blue-700" : "text-gray-500"}>{index === 0 ? t.primary : t.thumb + " " + index}</span>{index !== 0 && <button type="button" onClick={() => setAsPrimary(imageUrl)} className="text-blue-700 hover:underline">{t.setPrimary}</button>}<button type="button" onClick={() => removeImage(imageUrl)} className="text-red-600 hover:underline">{t.remove}</button></div></div>)}</div> : <div className="rounded-lg border border-dashed border-gray-300 bg-white p-5 text-center text-sm text-gray-500">{t.noImages}</div>}
      </div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">{t.specs}</label><textarea name="specifications" value={formData.specifications} onChange={handleChange} rows={6} placeholder={'{\n  "Data Rate": "10Gbps",\n  "Connector": "LC"\n}'} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y" /></div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">{t.sort}</label><input type="number" name="sort_order" value={formData.sort_order} onChange={handleChange} min={0} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div><div className="flex items-end gap-2 pb-2"><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="is_featured" checked={formData.is_featured} onChange={handleChange} className="w-4 h-4 text-blue-600" /><span className="text-sm font-medium text-gray-700">{t.featured}</span></label></div><div className="flex items-end gap-2 pb-2"><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" name="is_published" checked={formData.is_published} onChange={handleChange} className="w-4 h-4 text-blue-600" /><span className="text-sm font-medium text-gray-700">{t.published}</span></label></div></div>
      {error && <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>}
      <div className="flex gap-3 pt-2"><button type="submit" disabled={loading || uploadingImages} className="bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold px-6 py-2 rounded-lg transition-colors">{loading ? t.saving : isEdit ? t.saveEdit : t.create}</button><button type="button" onClick={() => router.push("/admin/products")} className="border border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-lg transition-colors">{t.cancel}</button></div>
    </form>
  );
}
