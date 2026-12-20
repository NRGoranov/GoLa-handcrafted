import CmsImage from "@/components/CmsImage";
import { formatEur } from "@/lib/legal/pricing";
import type { Locale } from "@/lib/i18n";
import { intrinsicContainMaxStyle, intrinsicSizesProductCard } from "@/lib/intrinsicImages";
import { type Product, isGiftBox } from "@/lib/products";
import { isMainCollectionHandbag } from "@/lib/products/product-placement";

type ProductCardProps = {
  product: Product;
  summary: string;
  onView: (product: Product) => void;
  copy: {
    viewDetails: string;
    aria: { viewDetailsFor: string };
  };
  locale: Locale;
};

export default function ProductCard({ product, summary, onView, copy, locale }: ProductCardProps) {
  const heroSrc = product.images.find((url) => typeof url === "string" && url.trim()) ?? "";
  const maxStyle = heroSrc ? intrinsicContainMaxStyle(heroSrc) : undefined;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-ivory/15 bg-[#111]">
      <button
        type="button"
        className="focus-ring relative mx-auto aspect-[4/5] w-full overflow-hidden text-left"
        style={maxStyle}
        onClick={() => onView(product)}
        aria-label={copy.aria.viewDetailsFor.replace("{name}", product.name)}
      >
        <CmsImage
          src={heroSrc}
          alt={
            isGiftBox(product)
              ? `${product.name} — handmade wooden packaging`
              : isMainCollectionHandbag(product)
                ? `${product.name} handcrafted wooden and leather handbag`
                : product.name
          }
          fill
          className="object-cover"
          sizes={heroSrc ? intrinsicSizesProductCard(heroSrc) : undefined}
        />
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h3 className="hyphens-auto break-words font-serif text-base leading-snug text-ivory sm:text-2xl">{product.name}</h3>
        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-caramel/90">
          {formatEur(product.priceEur, locale)}
        </p>
        <p className="mt-3 hidden text-sm text-mist sm:block">{summary}</p>
        <button
          type="button"
          className="focus-ring mt-auto inline-flex min-h-11 items-center justify-center rounded-full border border-caramel px-2 py-2 text-xs sm:mt-5 sm:px-4 sm:text-sm text-caramel transition hover:bg-caramel hover:text-ink"
          onClick={() => onView(product)}
        >
          {copy.viewDetails}
        </button>
      </div>
    </article>
  );
}
