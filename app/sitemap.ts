import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { legalDocs } from "@/lib/legal/copy";

const siteUrl = "https://www.gola-handcrafted.eu";

// No lastModified: a per-request "now" is a false freshness signal; add real dates when content has them.
function entry(path: string, changeFrequency: "weekly" | "yearly", priority: number) {
  return locales.map((locale) => ({
    url: `${siteUrl}/${locale}${path}`,
    changeFrequency,
    priority,
    alternates: {
      languages: {
        ...Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${path}`])),
        "x-default": `${siteUrl}/en${path}`
      }
    }
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...entry("", "weekly", 1),
    ...legalDocs.flatMap((doc) => entry(`/${doc}`, "yearly", 0.3))
  ];
}
