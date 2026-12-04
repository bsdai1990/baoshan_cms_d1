import type { Metadata } from "next";
import "./globals.css";

import { getSeoSiteDescription, getSeoSiteName, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: `%s | ${getSeoSiteName()}`,
    default: `${getSeoSiteName()} - ${getSeoSiteDescription()}`,
  },
  description: getSeoSiteDescription(),
  keywords: ["optical communication", "optical fiber", "optical cable", "optical module", "FTTH", "data center"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-US">
      <body className="antialiased">{children}</body>
    </html>
  );
}
