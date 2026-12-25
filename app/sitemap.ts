import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { legalDocs } from "@/lib/legal/copy";
import { getLanding, landingIds } from "@/lib/landing/pages";
import { getHomepageData } from "@/lib/content/homepage-data";
import { productPath } from "@/lib/products/product-path";

const siteUrl = "https://www.gola-handcrafted.eu";

// No lastModified: a per-request "now" is a false freshness signal; add real dates when content has them.
function entry(path: string | ((l: (typeof locales)[number]) => string), changeFrequency: "weekly" | "yearly", priority: number) {
  const p = (l: (typeof locales)[number]) => (typeof path === "string" ? path : path(l));
  return locales.map((locale) => ({
    url: `${siteUrl}/${locale}${p(locale)}`,
    changeFrequency,
    priority,
    alternates: {
      languages: {
        ...Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${p(l)}`])),
        "x-default": `${siteUrl}/en${p("en")}`
      }
    }
  }));
}

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { productRecords } = await getHomepageData("en");
  return [
    ...entry("", "weekly", 1),
    ...landingIds.flatMap((id) => entry((l) => `/${getLanding(id, l).slug}`, "weekly", 0.8)),
    ...productRecords.flatMap((r) => entry((l) => productPath(l, r.id).slice(3), "weekly", 0.7)),
    ...legalDocs.flatMap((doc) => entry(`/${doc}`, "yearly", 0.3))
  ];
}
