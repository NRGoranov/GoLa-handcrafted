import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LegalDocumentView from "@/components/LegalDocumentView";
import { getLegalDocument, isLegalDoc } from "@/lib/legal/copy";
import LandingPageView from "@/components/LandingPageView";
import { getLanding, landingBySlug, landingIds, landingPath } from "@/lib/landing/pages";
import { isLocale, locales, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return locales.flatMap((locale) => [
    ...(["privacy", "cookies", "legal-notice", "terms"] as const).map((doc) => ({ locale, doc })),
    ...landingIds.map((id) => ({ locale, doc: getLanding(id, locale).slug }))
  ]);
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string; doc: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, doc } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "en";
  const landing = landingBySlug(doc, locale);
  if (landing) {
    const page = getLanding(landing, locale);
    const other = locale === "en" ? "bg" : "en";
    const alt = (l: Locale) => landingPath(landing, l);
    return {
      title: { absolute: page.title },
      description: page.description,
      alternates: { canonical: alt(locale), languages: { en: alt("en"), bg: alt("bg"), "x-default": alt("en") } },
      openGraph: { title: page.title, description: page.description, url: alt(locale), siteName: "Gola Handcrafted", images: [{ url: "/images/logo.png", alt: "Gola Handcrafted logo" }], type: "website", locale: locale === "bg" ? "bg_BG" : "en_US", alternateLocale: other === "bg" ? "bg_BG" : "en_US" }
    };
  }
  if (!isLegalDoc(doc)) return { title: "Legal" };
  const document = getLegalDocument(locale, doc);
  return {
    title: document.title,
    description: document.description,
    alternates: {
      canonical: `/${locale}/${doc}`,
      languages: {
        en: `/en/${doc}`,
        bg: `/bg/${doc}`,
        "x-default": `/en/${doc}`
      }
    }
  };
}

export default async function LegalPage({
  params
}: {
  params: Promise<{ locale: string; doc: string }>;
}) {
  const { locale: rawLocale, doc } = await params;
  if (!isLocale(rawLocale)) notFound();
  const landing = landingBySlug(doc, rawLocale);
  if (landing) return <LandingPageView locale={rawLocale} id={landing} />;
  if (!isLegalDoc(doc)) notFound();
  const document = getLegalDocument(rawLocale, doc);
  return <LegalDocumentView locale={rawLocale} document={document} />;
}
