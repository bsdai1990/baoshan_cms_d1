"use client";

import { Maximize2, X } from "lucide-react";
import { useState } from "react";

export default function ProductImageViewer({
  src,
  alt,
}: {
  src: string | null | undefined;
  alt: string;
}) {
  const [open, setOpen] = useState(false);

  if (!src) {
    return (
      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex aspect-square items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-slate-50 to-blue-50 text-slate-400">
          No Image
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group block w-full overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 text-left shadow-sm"
        aria-label={`View larger image of ${alt}`}
      >
        <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-slate-50 to-blue-50">
          <img src={src} alt={alt} className="h-full w-full object-cover" />
          <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-2 text-xs font-semibold text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
            <Maximize2 size={14} />
            View large
          </div>
        </div>
      </button>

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
            src={src}
            alt={alt}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl bg-white object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
