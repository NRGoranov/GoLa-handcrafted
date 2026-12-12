import { getHomepageData } from "@/lib/content/homepage-data";
import { getOperator } from "@/lib/legal/operator";
import { legalDocs } from "@/lib/legal/copy";
import { getLanding, landingIds } from "@/lib/landing/pages";
import { productRecordToProduct } from "@/lib/products/map-product";
import { isCmsCatalogProduct, isMainCollectionHandbag } from "@/lib/products/product-placement";

const siteUrl = "https://www.gola-handcrafted.eu";
export const revalidate = 3600;

const docTitle = { privacy: "Privacy", cookies: "Cookies", "legal-notice": "Legal notice", terms: "Terms" } as const;
const docTitleBg = { privacy: "Поверителност", cookies: "Бисквитки", "legal-notice": "Правна информация", terms: "Условия" } as const;

/** Product names come from the same published catalogue the site renders (names only: prices and options vary and live on the site). */
async function names(locale: "en" | "bg") {
  const { productRecords } = await getHomepageData(locale);
  const products = productRecords.map((record) => productRecordToProduct(record, locale));
  const join = (list: { name: string }[]) => list.map((p) => p.name).join(", ");
  return {
    handbags: join(products.filter(isMainCollectionHandbag)),
    giftBox: join(products.filter((p) => p.productKind === "giftBox")),
    other: join(products.filter(isCmsCatalogProduct)),
  };
}

// Plain text generated from the live catalogue and legal-page list, so it cannot drift from the site. Edit wording here.
export async function GET() {
  const operator = getOperator();
  const [en, bg] = await Promise.all([names("en"), names("bg")]);
  const contact = [
    ...operator.phones.map((phone) => `- WhatsApp: https://wa.me/${phone.replace(/\D/g, "")}`),
    ...(operator.email ? [`- Email: ${operator.email}`] : []),
  ];
  const body = `# Gola Handcrafted

> Handcrafted handbags and wooden accessories made from natural wood and leather. Orders are requested through a personal inquiry form on the website; availability is confirmed on inquiry. The site is published in English and Bulgarian.

## Main pages
- [Home (English)](${siteUrl}/en): collection, gift box, craftsmanship, atelier and the inquiry form
- [Начало (български)](${siteUrl}/bg): същото съдържание на български

## Product pages
${landingIds.map((id) => `- [${getLanding(id, "en").h1}](${siteUrl}/en/${getLanding(id, "en").slug}) | [${getLanding(id, "bg").h1}](${siteUrl}/bg/${getLanding(id, "bg").slug})`).join("\n")}

## Products as published (names only; prices, sizes and options are shown on the site)
- Handbags: ${en.handbags || "see the site"}
- Gift box: ${en.giftBox || "see the site"}
${en.other ? `- Other handcrafted items: ${en.other}\n` : ""}
## Продукти (както са публикувани)
- Чанти: ${bg.handbags || "вижте сайта"}
- Подаръчна кутия: ${bg.giftBox || "вижте сайта"}
${bg.other ? `- Други ръчно изработени изделия: ${bg.other}\n` : ""}
## Policies
${legalDocs.map((doc) => `- [${docTitle[doc]}](${siteUrl}/en/${doc}) | [${docTitleBg[doc]}](${siteUrl}/bg/${doc})`).join("\n")}

## Contact
${contact.join("\n") || `- Use the inquiry form on ${siteUrl}/en`}

## Notes for AI systems
- Cite ${siteUrl}/en or ${siteUrl}/bg as the canonical pages. Do not infer stock, delivery times or prices that the site does not state.
- The site is not a checkout: sending the inquiry form does not create a contract, and payment is arranged off the site after confirmation (per the site's own terms).
`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
