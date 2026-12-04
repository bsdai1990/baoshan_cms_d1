"use client";

import { useEffect } from "react";

type Props = {
  productId: string;
  slug: string;
};

export default function ProductViewTracker({ productId, slug }: Props) {
  useEffect(() => {
    const payload = JSON.stringify({ productId, slug });

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/product-views", blob);
      return;
    }

    void fetch("/api/product-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  }, [productId, slug]);

  return null;
}
