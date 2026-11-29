import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { legalDocs } from "@/lib/legal/copy";

const siteUrl = "https://www.gola-handcrafted.eu";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return locales.flatMap((locale) => [
    {
      url: `${siteUrl}/${locale}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1
    },
    ...legalDocs.map((doc) => ({
      url: `${siteUrl}/${locale}/${doc}`,
      lastModified,
      changeFrequency: "yearly" as const,
      priority: 0.3
    }))
  ]);
}
