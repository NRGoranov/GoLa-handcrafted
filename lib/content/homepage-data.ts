import { unstable_cache } from "next/cache";
import { getGalleryGroupsForLocale } from "@/lib/gallery/gallery-store";
import { getResolvedHomepageLayout } from "@/lib/content/homepage-layout-store";
import { listSections } from "@/lib/content/sections-store";
import { getBuiltinSectionImageUrl, getSiteCopy } from "@/lib/content/resolve-site-copy";
import { listProducts } from "@/lib/products/products-store";
import type { Locale } from "@/lib/i18n";

export const PUBLIC_CONTENT_TAG = "public-content";

/**
 * Everything the public homepage reads from Supabase, fetched in parallel and kept in Next's shared
 * data cache for 60 s. The root layout reads cookies/headers, so the page itself renders per request;
 * without this every request paid ~10 sequential DB round trips. Admin writes call
 * revalidatePublicHomepages(), which busts this tag immediately. Errors throw and are not cached.
 */
export const getHomepageData = unstable_cache(
  async (locale: Locale) => {
    const [copy, craftsmanshipImageUrl, homepageLayout, galleryGroups, dynamicSections, productRecords] =
      await Promise.all([
        getSiteCopy(locale),
        getBuiltinSectionImageUrl("craftsmanship"),
        getResolvedHomepageLayout(),
        getGalleryGroupsForLocale(locale),
        listSections({ publishedOnly: true }),
        listProducts({ publishedOnly: true })
      ]);
    return { copy, craftsmanshipImageUrl, homepageLayout, galleryGroups, dynamicSections, productRecords };
  },
  ["homepage-data-v1"],
  { revalidate: 60, tags: [PUBLIC_CONTENT_TAG] }
);
