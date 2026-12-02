export function getProductThumbnailUrl(imageUrl: string | null | undefined) {
  if (!imageUrl) return imageUrl ?? null;

  const match = imageUrl.match(/^\/uploads\/products\/(?!thumbs\/)(.+)\.(jpe?g|png|webp)$/i);
  if (!match) return imageUrl;

  return `/uploads/products/thumbs/${match[1]}.webp`;
}
