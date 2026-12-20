"use client";

import { type Product } from "@/lib/products";
import { getLocalizedProductPreview, type Locale } from "@/lib/i18n";
import ProductCard from "./ProductCard";
import RevealItem from "./RevealItem";
import SectionHeading from "./SectionHeading";
import Link from "next/link";
import { landingPath } from "@/lib/landing/pages";

type CollectionCopy = { eyebrow: string; title: string; description: string };

type ProductCardCopy = {
  viewDetails: string;
  aria: { viewDetailsFor: string };
};

export default function CollectionSection({
  copy,
  locale,
  productCardCopy,
  items,
  sectionId = "collection",
  onViewProduct
}: {
  copy: CollectionCopy;
  locale: Locale;
  productCardCopy: ProductCardCopy;
  items: Product[] | undefined;
  sectionId?: string;
  onViewProduct: (product: Product) => void;
}) {
  const list = items ?? [];
  const guide = sectionId === "collection" ? "handbags" : sectionId === "jewellery" ? "earrings" : null;
  const localizedProducts = list.map((product) => {
    const preview = getLocalizedProductPreview(locale, product);
    return {
      ...product,
      name: preview.name,
      description: preview.detailDescription,
      cardSummary: product.cardSummary?.trim() || preview.cardSummary
    };
  });

  return (
    <section id={sectionId} className="border-y border-ivory/10 bg-[#0f0f0f] py-20 sm:py-24">
      <div className="container-luxury">
      <SectionHeading
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />
      {guide && <Link href={landingPath(guide, locale)} className="focus-ring mb-6 inline-flex min-h-11 items-center text-sm text-ivory underline decoration-ivory/40 underline-offset-4">
        {guide === "handbags"
          ? locale === "bg" ? "Как да изберете дървена чанта" : "Choosing a wooden handbag"
          : locale === "bg" ? "Разгледайте дървените обеци" : "Explore wooden earrings"}
      </Link>}

      <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 md:[&>*:last-child:nth-child(3n+1)]:col-start-2">
        {localizedProducts.map(({ cardSummary, ...product }, index) => (
          <RevealItem key={product.id} index={index}>
            <ProductCard
              product={product}
              summary={cardSummary}
              onView={onViewProduct}
              copy={productCardCopy}
              locale={locale}
            />
          </RevealItem>
        ))}
      </div>
      </div>
    </section>
  );
}
