import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import SmoothPageScroll from "@/components/SmoothPageScroll";
import HomePageMain from "@/components/HomePageMain";
import Footer from "@/components/Footer";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import { getHomepageData } from "@/lib/content/homepage-data";
import { buildHomepageNavLinks } from "@/lib/content/homepage-nav-links";
import { getCopy, isLocale } from "@/lib/i18n";
import { pricesIncludeVat } from "@/lib/legal/operator";
import { isGiftBox } from "@/lib/products";
import { productRecordToProduct } from "@/lib/products/map-product";
import { isMainCollectionHandbag, isCmsCatalogProduct } from "@/lib/products/product-placement";

const siteUrl = "https://www.gola-handcrafted.eu";

/** Refresh catalog + CMS sections from Supabase without a full redeploy. */
export const revalidate = 60;

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "bg" }];
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const copy = getCopy(locale);

  return {
    title: copy.seo.homeTitle,
    description: copy.seo.homeDescription,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        bg: "/bg",
        "x-default": "/en"
      }
    },
    openGraph: {
      title: copy.seo.ogTitle,
      description: copy.seo.ogDescription,
      url: `/${locale}`,
      siteName: "Gola Handcrafted",
      type: "website",
      locale: locale === "bg" ? "bg_BG" : "en_US",
      alternateLocale: locale === "bg" ? "en_US" : "bg_BG",
      images: [{ url: "/images/logo.png", width: 1200, height: 630, alt: "Gola Handcrafted logo" }]
    },
    twitter: {
      card: "summary_large_image",
      title: copy.seo.ogTitle,
      description: copy.seo.ogDescription,
      images: ["/images/logo.png"]
    }
  };
}

export default async function HomePage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const { copy, craftsmanshipImageUrl, homepageLayout, galleryGroups, dynamicSections, productRecords } =
    await getHomepageData(locale);
  const products = productRecords.map((record) => productRecordToProduct(record, locale));
  const handbagItems = products.filter(isMainCollectionHandbag);
  const earringItems = products.filter(isCmsCatalogProduct);
  const giftBoxItem = products.find((product) => product.productKind === "giftBox");
  const navLinks = buildHomepageNavLinks({
    locale,
    layout: homepageLayout,
    sections: dynamicSections
  });

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${siteUrl}/${locale}/#webpage`,
    url: `${siteUrl}/${locale}`,
    name: copy.seo.ogTitle,
    description: copy.seo.homeDescription,
    isPartOf: {
      "@id": `${siteUrl}/#website`
    },
    about: {
      "@id": `${siteUrl}/#organization`
    },
    inLanguage: locale
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: copy.seo.breadcrumbHome,
        item: `${siteUrl}/${locale}`
      }
    ]
  };

  const vatIncluded = pricesIncludeVat();

  const productsItemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        name: product.name,
        description: product.description,
        brand: { "@type": "Brand", name: "Gola Handcrafted" },
        image: product.images.map((image) => `${siteUrl}${image}`),
        offers: {
          "@type": "Offer",
          price: product.priceEur.toString(),
          priceCurrency: "EUR",
          ...(vatIncluded === null ? {} : { valueAddedTaxIncluded: vatIncluded }),
          url: `${siteUrl}/${locale}/${isGiftBox(product) ? "#gift-box" : "#collection"}`
        }
      }
    }))
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productsItemListJsonLd) }}
      />
      <a href="#main-content" className="focus-ring sr-only focus:not-sr-only">
        {locale === "bg" ? "Към съдържанието" : "Skip to content"}
      </a>
      <SmoothPageScroll />
      <Navbar copy={copy.nav} locale={locale} links={navLinks} />
      <main id="main-content">
        <HomePageMain
          locale={locale}
          copy={copy}
          layout={homepageLayout}
          craftsmanshipImageUrl={craftsmanshipImageUrl}
          galleryGroups={galleryGroups}
          dynamicSections={dynamicSections}
          products={products}
          handbagItems={handbagItems}
          earringItems={earringItems}
          giftBoxItem={giftBoxItem}
        />
      </main>
      <ScrollToTopButton label={copy.nav.goToTop} />
      <Footer copy={copy.footer} locale={locale} />
    </>
  );
}

