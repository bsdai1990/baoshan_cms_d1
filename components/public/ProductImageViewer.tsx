"use client";

import { Maximize2, X } from "lucide-react";
import { useMemo, useState } from "react";

import { getProductThumbnailUrl } from "@/lib/product-image";

function uniqueImages(images: Array<string | null | undefined>) {
  const seen = new Set<string>();
  return images
    .map((image) => image?.trim())
    .filter((image): image is string => Boolean(image))
    .filter((image) => {
      if (seen.has(image)) return false;
      seen.add(image);
      return true;
    });
}

export default function ProductImageViewer({
  src,
  images,
  alt,
}: {
  src?: string | null;
  images?: Array<string | null | undefined>;
  alt: string;
}) {
  const allImages = useMemo(() => uniqueImages([src, ...(images ?? [])]), [src, images]);
  const [selectedImage, setSelectedImage] = useState(allImages[0] ?? null);
  const [open, setOpen] = useState(false);

  const activeImage = selectedImage && allImages.includes(selectedImage) ? selectedImage : allImages[0] ?? null;
  const thumbnails = allImages.slice(0, 4);

  if (!activeImage) {
    return (
      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex aspect-square items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-slate-50 to-blue-50 text-slate-400">
          No Image
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group block w-full overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 text-left shadow-sm"
        aria-label={`View larger image of ${alt}`}
      >
        <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-slate-50 to-blue-50">
          <img src={activeImage} alt={alt} className="h-full w-full object-cover" />
          <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-2 text-xs font-semibold text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
            <Maximize2 size={14} />
            View large
          </div>
        </div>
      </button>

      {thumbnails.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {thumbnails.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setSelectedImage(image)}
              className={`overflow-hidden rounded-2xl border bg-white p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md ${
                image === activeImage ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200"
              }`}
              aria-label={`Show product image ${index + 1} of ${alt}`}
            >
              <div className="aspect-square overflow-hidden rounded-xl bg-slate-50">
                <img
                  src={getProductThumbnailUrl(image) ?? image}
                  alt={`${alt} image ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg hover:bg-slate-100"
            aria-label="Close large image"
          >
            <X size={22} />
          </button>
          <img
            src={activeImage}
            alt={alt}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl bg-white object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
