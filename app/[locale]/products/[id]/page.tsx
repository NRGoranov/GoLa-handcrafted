import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CmsImage from "@/components/CmsImage";
import CookieSettingsButton from "@/components/CookieSettingsButton";
import { getHomepageData } from "@/lib/content/homepage-data";
import { isLocale, type Locale } from "@/lib/i18n";
import { WHATSAPP } from "@/lib/landing/pages";
import { legalChrome, legalNav } from "@/lib/legal/copy";
import { formatEur } from "@/lib/legal/pricing";
import { productRecordToProduct } from "@/lib/products/map-product";
import { productPath } from "@/lib/products/product-path";

const siteUrl = "https://www.gola-handcrafted.eu";
const link = "focus-ring underline decoration-ivory/30 underline-offset-4 hover:text-ivory";
export const revalidate = 3600;

async function load(rawLocale: string, id: string) {
  if (!isLocale(rawLocale)) return null;
  const { productRecords } = await getHomepageData(rawLocale);
  const record = productRecords.find((r) => r.id === decodeURIComponent(id));
  return record ? { locale: rawLocale as Locale, product: productRecordToProduct(record, rawLocale) } : null;
}

const abs = (src: string) => (src.startsWith("http") ? src : `${siteUrl}${src}`);
const summary = (text: string) => text.split(/\n+/)[0].slice(0, 155);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale: l, id } = await params;
  const found = await load(l, id);
  if (!found) return {};
  const { locale, product } = found;
  const alt = (x: Locale) => productPath(x, product.id);
  const title = `${product.name} | ${locale === "bg" ? "ръчна изработка" : "handcrafted"} | GoLa`;
  return {
    title: { absolute: title },
    description: summary(product.description),
    alternates: { canonical: alt(locale), languages: { en: alt("en"), bg: alt("bg"), "x-default": alt("en") } },
    openGraph: { title, description: summary(product.description), url: alt(locale), siteName: "Gola Handcrafted", images: product.images.slice(0, 1).map((src) => ({ url: abs(src), alt: product.name })), type: "website" }
  };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const found = await load(l, id);
  if (!found) notFound();
  const { locale, product } = found;
  const bg = locale === "bg";
  const chrome = legalChrome(locale);
  // Details bound to record fields (model, size, price) arrive empty here and are shown elsewhere on the page.
  const details = (product.details ?? []).filter((d) => d.value.trim());
  const url = `${siteUrl}${productPath(locale, product.id)}`;
  const hello = bg ? `Здравейте! Интересувам се от ${product.name}: ${url}` : `Hello! I am interested in ${product.name}: ${url}`;
  // Only what the page itself shows: name, description, photos and the listed starting price. Every piece is made to order.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image: product.images.map(abs),
      brand: { "@type": "Brand", name: "Gola Handcrafted" },
      url,
      ...(product.priceEur > 0
        ? { offers: { "@type": "Offer", price: product.priceEur, priceCurrency: "EUR", availability: "https://schema.org/MadeToOrder", url } }
        : {})
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Gola Handcrafted", item: `${siteUrl}/${locale}` },
        { "@type": "ListItem", position: 2, name: product.name, item: url }
      ]
    }
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="container-luxury flex items-center justify-between gap-4 py-8">
        <Link href={`/${locale}`} className="focus-ring font-serif text-2xl text-ivory">Gola Handcrafted</Link>
        <Link href={`/${locale}#collection`} className={`${link} text-sm text-mist`}>{chrome.backHome}</Link>
      </header>
      <main className="container-luxury pb-20">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="order-last grid grid-cols-2 gap-3 md:order-none">
            {product.images.slice(0, 4).map((src, i) => (
              <div key={src} className={`relative aspect-square overflow-hidden rounded-2xl bg-ink/40 ${i === 0 ? "col-span-2" : ""}`}>
                <CmsImage src={src} alt={i === 0 ? product.name : `${product.name}, ${i + 1}`} fill className="object-contain" sizes="(max-width: 768px) 100vw, 50vw" priority={i === 0} loading={i === 0 ? "eager" : "lazy"} />
              </div>
            ))}
          </div>
          <div>
            <h1 className="font-serif text-4xl text-ivory sm:text-5xl">{product.name}</h1>
            {product.priceEur > 0 ? (
              <p className="mt-4 text-lg text-caramel">{bg ? "от " : "From "}{formatEur(product.priceEur, locale)}</p>
            ) : null}
            {product.description.split(/\n+/).map((p) => (
              <p key={p} className="mt-4 text-sm leading-relaxed text-ivory/85 sm:text-base">{p}</p>
            ))}
            {product.dimensions ? (
              <p className="mt-4 text-sm text-mist">{bg ? "Размери: " : "Dimensions: "}{product.dimensions}</p>
            ) : null}
            {details.length ? (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ivory/85">
                {details.map((d) => (<li key={d.label}><span className="text-ivory">{d.label}:</span> {d.value}</li>))}
              </ul>
            ) : null}
            <p className="mt-6 text-sm text-mist">{bg ? "Всяко изделие се изработва по поръчка. Цената и срокът се потвърждават след запитване." : "Every piece is made to order. Price and timing are confirmed after your inquiry."}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/${locale}#inquiry`} className="focus-ring inline-flex min-h-11 items-center rounded-full bg-caramel px-6 py-3 text-sm font-medium text-ink hover:bg-[#c99d6b]">
                {bg ? "Изпратете запитване" : "Send an inquiry"}
              </Link>
              <a href={`${WHATSAPP[0].href}?text=${encodeURIComponent(hello)}`} className="focus-ring inline-flex min-h-11 items-center rounded-full border border-ivory/50 px-6 py-3 text-sm text-ivory hover:border-caramel hover:text-caramel">
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </main>
      <footer className="container-luxury pb-12">
        <nav aria-label={chrome.navLabel} className="flex flex-wrap gap-x-5 gap-y-2 border-t border-ivory/10 pt-6 text-xs text-mist">
          {legalNav(locale).map((item) => (<Link key={item.href} href={item.href} className={link}>{item.label}</Link>))}
          <CookieSettingsButton label={chrome.cookieSettings} />
        </nav>
      </footer>
    </>
  );
}
