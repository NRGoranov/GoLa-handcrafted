import Link from "next/link";
import CookieSettingsButton from "@/components/CookieSettingsButton";
import { legalChrome, legalNav } from "@/lib/legal/copy";
import { getLanding, landingPath, WHATSAPP, type LandingId } from "@/lib/landing/pages";
import type { Locale } from "@/lib/i18n";
import { getHomepageData } from "@/lib/content/homepage-data";
import { productRecordToProduct } from "@/lib/products/map-product";
import { isCmsCatalogProduct, isMainCollectionHandbag } from "@/lib/products/product-placement";
import { productPath } from "@/lib/products/product-path";

const siteUrl = "https://www.gola-handcrafted.eu";
const link = "focus-ring underline decoration-ivory/30 underline-offset-4 hover:text-ivory";

export default async function LandingPageView({ locale, id }: { locale: Locale; id: LandingId }) {
  const page = getLanding(id, locale);
  const { productRecords } = await getHomepageData(locale);
  const all = productRecords.map((r) => productRecordToProduct(r, locale));
  // Earrings are catalogue items in the live "jewellery" category (or one named for earrings); the rest map by kind.
  const models = all.filter((p) =>
    id === "handbags" ? isMainCollectionHandbag(p) : id === "giftBox" ? p.productKind === "giftBox" : isCmsCatalogProduct(p) && /jewel|ear|obe|обец/i.test(p.categorySlug ?? "")
  );
  const chrome = legalChrome(locale);
  const bg = locale === "bg";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Gola Handcrafted", item: `${siteUrl}/${locale}` },
      { "@type": "ListItem", position: 2, name: page.h1, item: `${siteUrl}${landingPath(id, locale)}` }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#landing-content" className="focus-ring sr-only focus:not-sr-only">
        {bg ? "Към съдържанието" : "Skip to content"}
      </a>
      <header className="container-luxury flex items-center justify-between gap-4 py-8">
        <Link href={`/${locale}`} className="focus-ring font-serif text-2xl text-ivory">
          Gola Handcrafted
        </Link>
        <Link href={`/${locale}`} className={`${link} text-sm text-mist`}>
          {chrome.backHome}
        </Link>
      </header>
      <main id="landing-content" className="container-luxury pb-20">
        <h1 className="max-w-3xl font-serif text-4xl text-ivory sm:text-5xl">{page.h1}</h1>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-mist sm:text-base">{page.intro}</p>
        <div className="mt-10 max-w-3xl space-y-10">
          {page.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-serif text-2xl text-ivory">{s.heading}</h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-3 text-sm leading-relaxed text-ivory/85 sm:text-base">{p}</p>
              ))}
              {s.table ? (
                <div className="mt-4">
                  <table className="block w-full text-left text-sm text-ivory/85 sm:table">
                    <thead className="hidden sm:table-header-group">
                      <tr className="border-b border-ivory/20 text-xs uppercase tracking-[0.18em] text-caramel">
                        {s.table.head.map((h) => (<th key={h} scope="col" className="py-2 pr-4 font-normal">{h}</th>))}
                      </tr>
                    </thead>
                    <tbody className="block sm:table-row-group">
                      {s.table.rows.map((r) => (
                        <tr key={r[0]} className="flex flex-wrap gap-x-4 border-b border-ivory/10 py-2 align-top sm:table-row sm:py-0">
                          {r.map((c, i) => (<td key={i} className={c.length > 30 ? "order-last w-full py-1 sm:w-auto sm:py-2 sm:pr-4" : "py-1 sm:py-2 sm:pr-4"}>{c}</td>))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {s.note ? <p className="mt-2 text-xs text-mist">{s.note}</p> : null}
              {s.items ? (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ivory/85 sm:text-base">
                  {s.items.map((it) => (
                    <li key={Array.isArray(it) ? it[0] : it}>
                      {Array.isArray(it) ? (<><span className="text-ivory">{it[0]}:</span> {it[1]}</>) : it}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
        {models.length ? (
          <section className="mt-10 max-w-3xl">
            <h2 className="font-serif text-2xl text-ivory">{bg ? "Модели" : "Models"}</h2>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {models.map((p) => (<li key={p.id}><Link href={productPath(locale, p.id)} className={link}>{p.name}</Link></li>))}
            </ul>
          </section>
        ) : null}
        <div className="mt-10 max-w-3xl border-t border-ivory/10 pt-8">
          <Link href={page.cta.href} className="focus-ring inline-block rounded-full border border-caramel px-6 py-3 text-sm text-ivory transition hover:bg-caramel/20">
            {page.cta.label}
          </Link>
          <p className="mt-5 text-sm text-mist">
            {page.ctaNote}{" "}
            {WHATSAPP.map((w, i) => (
              <span key={w.href}>
                {i ? " · " : ""}
                <a href={w.href} className={link}>{w.label}</a>
              </span>
            ))}
          </p>
          <p className="mt-6 text-sm text-mist">
            {bg ? "Вижте също:" : "See also:"}{" "}
            {page.related.map((r, i) => (
              <span key={r}>
                {i ? " · " : ""}
                <Link href={landingPath(r, locale)} className={link}>{getLanding(r, locale).h1.split(",")[0].split(" for ")[0]}</Link>
              </span>
            ))}
          </p>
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
