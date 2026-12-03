export const SITE_URL = "https://www.ysourcetech.com";
export const SITE_NAME = "Baoshan Optical";

export function absoluteUrl(pathOrUrl?: string | null) {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return new URL(pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`, SITE_URL).toString();
}

export function truncateDescription(value?: string | null, maxLength = 155) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trim()}…`;
}
