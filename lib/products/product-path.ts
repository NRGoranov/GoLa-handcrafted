import type { Locale } from "@/lib/i18n";

/** One crawlable page per published product, so each model can be found and shared on its own. */
export const productPath = (locale: Locale, id: string) => `/${locale}/products/${encodeURIComponent(id)}`;
