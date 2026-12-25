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
import { resolvePublicDetailRows } from "@/lib/products/product-details";
import { isHandbag } from "@/lib/products";
import { productPath } from "@/lib/products/product-path";

const siteUrl = "https://www.gola-handcrafted.eu";
const link = "focus-ring underline decoration-ivory/30 underline-offset-4 hover:text-ivory";
export const revalidate = 3600;

async function load(rawLocale: string, id: string) {
  if (!isLocale(rawLocale)) return null;
  const { productRecords, copy } = await getHomepageData(rawLocale);
  const record = productRecords.find((r) => r.id === decodeURIComponent(id));
  if (!record) return null;
  // Pieces from the same range: main handbags, one catalogue category, or the gift box.
  const range = (r: typeof record) => `${r.productKind}:${(r.categorySlug ?? "").trim()}`;
  const others = productRecords
    .filter((r) => r.id !== record.id && range(r) === range(record))
    .map((r) => ({ id: r.id, name: productRecordToProduct(r, rawLocale).name }));
  return { locale: rawLocale as Locale, product: productRecordToProduct(record, rawLocale), copy, others };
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
  const { locale, product, copy, others } = found;
  const bg = locale === "bg";
  const chrome = legalChrome(locale);
  // The same facts, labels and units as the product popup. Price is left out: the page shows it as a starting price.
  const details = product.details ?? [];
  const priceIds = new Set(details.filter((d) => d.binding === "price").map((d) => d.id));
  const rows = resolvePublicDetailRows({
    details,
    productKind: product.productKind,
    model: isHandbag(product) ? product.model : null,
    customizable: product.customizable,
    displayPrice: product.priceEur,
    displayDimensions: product.dimensions,
    locale,
    labels: copy.product.labels,
    values: copy.product.values
  }).filter((r) => r.value && !priceIds.has(r.id));
  const photo = (src: string, i: number, extra = "") => (
    <div key={`${src}${extra}`} className={`relative aspect-square overflow-hidden rounded-2xl bg-ink/40 ${i === 0 ? "col-span-2" : ""} ${extra}`}>
      <CmsImage src={src} alt={i === 0 ? product.name : `${product.name}, ${i + 1}`} fill className="object-contain" sizes="(max-width: 768px) 100vw, 50vw" priority={i === 0} loading={i === 0 ? "eager" : "lazy"} />
    </div>
  );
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
            {/* On phones the first photo sits under the price instead. */}
            {product.images.slice(0, 4).map((src, i) => photo(src, i, i === 0 ? "hidden md:block" : ""))}
          </div>
          <div>
            <h1 className="font-serif text-4xl text-ivory sm:text-5xl">{product.name}</h1>
            {product.priceEur > 0 ? (
              <p className="mt-4 text-lg text-caramel">{bg ? "от " : "From "}{formatEur(product.priceEur, locale)}</p>
            ) : null}
            {product.images[0] ? <div className="mt-6 grid grid-cols-2 md:hidden">{photo(product.images[0], 0)}</div> : null}
            {product.description.split(/\n+/).map((p) => (
              <p key={p} className="mt-4 text-sm leading-relaxed text-ivory/85 sm:text-base">{p}</p>
            ))}
            {rows.length ? (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ivory/85">
                {rows.map((r) => (
                  <li key={r.id}>
                    <span className="text-ivory">{r.label}:</span> {r.value}
                    {/* The unit hint only where the size is plain numbers. */}
                    {r.hint && /\d/.test(r.value) && !/cm|см/i.test(r.value) ? <span className="text-mist"> · {r.hint}</span> : null}
                  </li>
                ))}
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
        {others.length ? (
          <nav aria-labelledby="more-models" className="mt-16 border-t border-ivory/10 pt-8">
            <h2 id="more-models" className="font-serif text-2xl text-ivory">{bg ? "Още модели" : "More models"}</h2>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
              {others.map((o) => (
                <li key={o.id}><Link href={productPath(locale, o.id)} className={`${link} inline-flex min-h-11 items-center text-sm text-ivory/85`}>{o.name}</Link></li>
              ))}
            </ul>
          </nav>
        ) : null}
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
