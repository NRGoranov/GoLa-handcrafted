import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { legalDocs } from "@/lib/legal/copy";
import { getLanding, landingIds } from "@/lib/landing/pages";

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

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...entry("", "weekly", 1),
    ...landingIds.flatMap((id) => entry((l) => `/${getLanding(id, l).slug}`, "weekly", 0.8)),
    ...legalDocs.flatMap((doc) => entry(`/${doc}`, "yearly", 0.3))
  ];
}
