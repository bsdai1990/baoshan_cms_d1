import { getPublicSettingsMap } from "@/lib/public-data";

export const SITE_URL = "https://www.ysourcetech.com";
export const SITE_NAME = "Shenzhen BTON Communication Co., Ltd";

export function getSeoSiteName() {
  return getPublicSettingsMap().site_name ?? SITE_NAME;
}

export function getSeoSiteDescription() {
  return (
    getPublicSettingsMap().site_tagline ??
    "Professional optical communication products and solutions."
  );
}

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
