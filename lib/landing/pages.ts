import type { Locale } from "@/lib/i18n";

export type LandingId = "handbags" | "giftBox" | "earrings";
type Item = string | [label: string, text: string];
type Section = { heading: string; paragraphs?: string[]; items?: Item[]; table?: { head: string[]; rows: string[][] }; note?: string };
export type LandingPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: Section[];
  cta: { label: string; href: string };
  ctaNote: string;
  related: LandingId[];
};

export const WHATSAPP = [
  { label: "+359 887 509 906", href: "https://wa.me/359887509906" },
  { label: "+359 887 297 480", href: "https://wa.me/359887297480" }
];
export const landingIds: LandingId[] = ["handbags", "giftBox", "earrings"];

const earringEn = ["floral symmetry, ornamental pattern", "flowing curves and openwork, blooming-flower inspiration", "geometric structure with an illusion of movement", "rectangular lines with an organic-inspired geometric cut-out", "mandala-inspired floral symmetry, circular", "Celtic Harmony: an intricate knot pattern", "Celtic-inspired spiral", "Eternal Flow: a flowing circular pattern", "Spiral Harmony: a fine spiral cut", "classic teardrop with a delicate cut pattern", "clean leaf-inspired silhouette", "Tree of Life design", "stud earrings with a floral-inspired cut, circular"];
const earringBg = ["флорална симетрия, орнаментален мотив", "плавни извивки и ажурни детайли, вдъхновени от разцъфнали цветя", "геометрична структура с илюзия за движение", "правоъгълни линии с геометрична изрезка, вдъхновена от органични форми", "флорална симетрия, вдъхновена от мандала, кръгла форма", "Celtic Harmony: сложен келтски възел", "келтска спирала", "Eternal Flow: плавен кръгов мотив", "Spiral Harmony: фина спирала", "класическа форма на капка с нежна изрезка", "изчистен силует на листо", "дървото на живота", "обеци тип копче с флорална изрезка, кръгла форма"];
const eur = (n: number, l: Locale) => (l === "bg" ? `${n} €` : `€${n}`);

export function getLanding(id: LandingId, l: Locale): LandingPage {
  const bg = l === "bg";
  const inq = `/${l}#inquiry`;
  if (id === "handbags") {
    return {
      slug: bg ? "darveni-chanti" : "wooden-handbags",
      title: bg ? "Ръчно изработени чанти от дърво и кожа | GoLa" : "Handcrafted Wooden & Leather Handbags | GoLa",
      description: bg
        ? "Чанти от дърво и кожа, изработени на ръка по поръчка. Пет модела от 70 €, четири цвята дърво за всеки модел. Изпратете запитване до GoLa."
        : "Wooden and leather handbags, made to order by hand. Five models from €70, four wood finishes on every model. Send GoLa an inquiry.",
      h1: bg ? "Ръчно изработени чанти от дърво и кожа, по поръчка" : "Handcrafted wooden and leather handbags, made to order",
      intro: bg
        ? "Всяка чанта GoLa съчетава естествено дърво и кожа и е довършена на ръка, така че двата материала да изглеждат като едно цяло. Всяка чанта се изработва по поръчка: вие избирате модела и детайлите, а GoLa я изработва за вас."
        : "Every GoLa handbag combines natural wood and leather, finished by hand so the two materials read as one quiet statement. Each bag is made to order: you choose the model and the details, and GoLa makes it for you.",
      sections: [
        {
          heading: bg ? "Пет модела" : "Five models",
          table: {
            head: bg ? ["Модел", "Характер", "Размери", "Цена"] : ["Model", "Character", "Size", "Price"],
            rows: bg
              ? [
                  ["Модел 1", "Компактна елегантност и изчистено присъствие, за ежедневна изисканост.", "23 x 15,6 x 7,4 см", eur(120, l)],
                  ["Модел 2", "Балансирани пропорции и богата текстура, за семпли, но запомнящи се аксесоари.", "22 x 14 x 6,5 см", eur(100, l)],
                  ["Модел 3", "Смел характер и повече пространство, с занаятчийска дълбочина за пътуване и специални поводи.", "22 x 11,5 x 6 см", eur(90, l)],
                  ["Модел 4", "По-лек силует с премерени пропорции, за ежедневна елегантност.", "17 x 11,5 x 6 см", eur(70, l)],
                  ["Модел 5", "Естествено дърво и мека велурена кожа, извит капак и фино гравирани декоративни шарки.", "при запитване", eur(160, l)]
                ]
              : [
                  ["Model 1", "Compact elegance and refined presence, crafted for everyday distinction.", "23 x 15.6 x 7.4 cm", eur(120, l)],
                  ["Model 2", "Balanced in proportion and rich in texture, for understated statement pieces.", "22 x 14 x 6.5 cm", eur(100, l)],
                  ["Model 3", "Bold character and spacious intent, with artisan depth for travel and occasions.", "22 x 11.5 x 6 cm", eur(90, l)],
                  ["Model 4", "A lighter silhouette with poised proportions, for refined everyday carry.", "17 x 11.5 x 6 cm", eur(70, l)],
                  ["Model 5", "Natural wood and soft suede leather, a curved flap and finely engraved decorative patterns.", "on request", eur(160, l)]
                ]
          },
          note: bg ? "Цените и размерите са тези, публикувани на сайта." : "Prices and sizes are the ones published on the site."
        },
        {
          heading: bg ? "Направете я своя" : "Make it yours",
          items: bg
            ? [["Цвят на дървото", "естествен, орех, махагон или абанос, наличен за всеки модел."], ["Цвят отвътре", "девет варианта, от светло бежово и маслинено зелено до бордо, тийл, розово, черно, антрацит, корал и коняк."], ["Цвят на верижката", "златен, сребърен, бронзов или черен."], ["Персонално гравиране", "по желание, като добавка."]]
            : [["Wood finish", "Natural, Walnut, Mahogany or Ebony, available on every model."], ["Inside colour", "nine options, from Light Beige and Olive Green to Burgundy, Teal, Blush, Black, Charcoal, Coral and Cognac."], ["Chain colour", "Gold, Silver, Bronze or Black."], ["Custom engraving", "optional add-on."]]
        },
        {
          heading: bg ? "Как се поръчва" : "How ordering works",
          paragraphs: bg
            ? ["GoLa работи чрез лично запитване, а не през онлайн количка. Изберете модел и опции, споделете какво търсите и получавате личен отговор. За индивидуална идея попитайте за специална поръчка."]
            : ["GoLa works by personal inquiry, not through an online checkout. Pick a model and your options, tell GoLa what you have in mind, and you get a personal reply. For a one-off idea, ask about a special commission."]
        }
      ],
      cta: { label: bg ? "Изпратете запитване" : "Send an inquiry", href: inq },
      ctaNote: bg ? "Или пишете на GoLa във WhatsApp:" : "Or message GoLa on WhatsApp:",
      related: ["giftBox", "earrings"]
    };
  }
  if (id === "giftBox") {
    return {
      slug: bg ? "podarachna-kutiya-ot-darvo" : "wooden-gift-box",
      title: bg ? "Дървена подаръчна кутия с гравиране | GoLa" : "Handmade Wooden Gift Box with Engraving | GoLa",
      description: bg
        ? "Дървена подаръчна кутия на ръка в размери S, M и L от 20 €, с избор на хартия и по желание гравиране. Свържете се с GoLa за единични или специални поръчки."
        : "Handmade wooden gift box in sizes S, M and L from €20, with paper lining colours and optional engraving. Contact GoLa for single or special orders.",
      h1: bg ? "Ръчно изработена дървена кутия за чанти и бижута" : "Handmade wooden gift box for handbags and jewellery",
      intro: bg
        ? "Опаковка, която е част от подаръка. Подаръчната кутия на GoLa е изработена на ръка от висококачествен шперплат с прецизни зъбови съединения и изискан финиш в цвят орех. Изберете размер, цвят на хартиената подложка и, ако желаете, персонално гравиране."
        : "Packaging that is part of the gift. The GoLa gift box is handmade from high-quality plywood with precise finger joints and a refined walnut finish. Choose the size, the paper lining colour and, if you like, custom engraving.",
      sections: [
        {
          heading: bg ? "Размери и цени" : "Sizes and prices",
          table: {
            head: bg ? ["Размер", "Габарити", "Цена"] : ["Size", "Dimensions", "Price"],
            rows: [["S", bg ? "18 x 12 x 6 см" : "18 x 12 x 6 cm", eur(20, l)], ["M", bg ? "23 x 15 x 8 см" : "23 x 15 x 8 cm", eur(25, l)], ["L", bg ? "28 x 20 x 10 см" : "28 x 20 x 10 cm", eur(32, l)]]
          },
          items: bg
            ? [["Хартиена подложка", "айвори, крем, крафт, черен, розово или тъмносин."], ["Покритие на дървото", "естествен, орех, махагон или абанос."], ["Персонално гравиране", "по желание, за брандиране или подарък."], ["Приложение", "подходяща за чанти, бижута и занаятчийски изделия; може да се добави към чанта или обеци на GoLa."]]
            : [["Paper lining", "Ivory, Cream, Kraft, Black, Blush or Navy."], ["Wood coating", "Natural, Walnut, Mahogany or Ebony."], ["Custom engraving", "optional, for branding or gifts."], ["Use", "made to hold handbags, jewellery and artisan pieces; it can also be added to a GoLa handbag or earrings order."]]
        },
        {
          heading: bg ? "Търсите кутия самостоятелно, повече бройки или нещо специално?" : "Want a gift box on its own, several boxes or something special?",
          paragraphs: bg
            ? ["Свържете се директно с GoLa и опишете какво ви трябва: една кутия без чанта, по-голямо количество или специален размер или гравиране. GoLa ще ви отговори лично."]
            : ["Contact GoLa directly and describe what you need: a single box without a bag, a larger quantity, or a special size or engraving. GoLa will reply personally."]
        }
      ],
      cta: { label: bg ? "Изпратете запитване" : "Send an inquiry", href: inq },
      ctaNote: bg ? "Или пишете на GoLa във WhatsApp:" : "Or message GoLa on WhatsApp:",
      related: ["handbags", "earrings"]
    };
  }
  return {
    slug: bg ? "darveni-obetsi" : "wooden-earrings",
    title: bg ? "Дървени обеци ръчна изработка | GoLa" : "Handmade Wooden Earrings, Laser-Cut Birch | GoLa",
    description: bg
      ? "Тринадесет дизайна дървени обеци от 7 €, изрязани с лазер от брезов шперплат или дърво. Попитайте GoLa за финиш и подаръчна кутия."
      : "Thirteen handmade wooden earring designs from €7, laser-cut from birch plywood or natural wood. Ask GoLa about finishes and gift boxes.",
    h1: bg ? "Дървени обеци ръчна изработка" : "Handmade wooden earrings",
    intro: bg
      ? "Леки обеци, изрязани с лазер от брезов шперплат или естествено дърво и довършени на ръка. Всяка двойка има структурата и характера на истинско дърво, затова няма две напълно еднакви."
      : "Lightweight earrings laser-cut from birch plywood or natural wood, then finished by hand. Every pair has the grain and character of real wood, so no two pairs are exactly alike.",
    sections: [
      {
        heading: bg ? "Тринадесет дизайна" : "Thirteen designs",
        table: {
          head: bg ? ["Дизайн", "Мотив", "Цена"] : ["Design", "Pattern", "Price"],
          rows: (bg ? earringBg : earringEn).map((d, i) => [`${bg ? "Модел" : "Model"} ${i + 1}`, d, eur(i === 12 ? 7 : 20, l)])
        },
        items: bg
          ? [["Финиш", "където дизайнът го предлага, естествено дърво или тъмно оцветяване / тъмен орех. Вижте страницата на съответния модел."], ["Закопчаване", "стоманени куки (Spiral Harmony, Модел 9) и щифтове от неръждаема стомана (обеци тип копче, Модел 13)."], ["Подарък", "ръчно изработена дървена подаръчна кутия е налична като допълнение по желание."]]
          : [["Finish", "where a design offers it, natural wood or a dark stained / dark walnut finish. Check the product page of the model you like."], ["Fittings", "steel hooks (Spiral Harmony, Model 9) and stainless steel posts (stud Model 13), as stated on those product pages."], ["Gift", "a handcrafted wooden gift box is available as an optional add-on."]]
      },
      {
        heading: bg ? "Имате въпрос за дизайн или финиш?" : "A question about a design or finish?",
        paragraphs: bg ? ["Попитайте GoLa за любимия ви дизайн или за двойка с финиш, който не виждате в списъка."] : ["Ask GoLa about your favourite design or a pair with a finish you do not see listed."]
      }
    ],
    cta: { label: bg ? "Изпратете запитване" : "Send an inquiry", href: inq },
    ctaNote: bg ? "Или пишете на GoLa във WhatsApp:" : "Or message GoLa on WhatsApp:",
    related: ["handbags", "giftBox"]
  };
}

export function landingBySlug(slug: string, l: Locale): LandingId | null {
  return landingIds.find((id) => getLanding(id, l).slug === slug) ?? null;
}
export function landingPath(id: LandingId, l: Locale) {
  return `/${l}/${getLanding(id, l).slug}`;
}
