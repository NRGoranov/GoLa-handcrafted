/** Kinds of site a visit can begin from, read from the referrer the browser already sends. */
export const ARRIVALS = ["search", "ai", "social", "other-site", "direct", "internal"] as const;
export type Arrival = (typeof ARRIVALS)[number];
export const ARRIVAL_EVENTS = ["visit", "whatsapp", "inquiry"] as const;
export type ArrivalEvent = (typeof ARRIVAL_EVENTS)[number];

export const isArrival = (value: unknown): value is Arrival => ARRIVALS.includes(value as Arrival);

/**
 * Client-side navigation keeps the landing referrer, so a later tap or inquiry still shows where the visit began;
 * after a full reload the referrer is our own page ("internal": origin unknown). Nothing is stored in the browser.
 */
export function arrivalKind(referrer: string, ownHost: string): Arrival {
  if (!referrer) return "direct";
  if (referrer.startsWith("android-app://com.google.android.googlequicksearchbox")) return "search";
  let host: string;
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "other-site";
  }
  if (host === ownHost.replace(/^www\./, "")) return "internal";
  const is = (re: RegExp) => re.test(host);
  // Before search: gemini.google.com and copilot.microsoft.com are assistants, not result pages.
  if (is(/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|chat\.deepseek\.com|grok\.com)$/)) return "ai";
  if (is(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|ecosia\.org|search\.brave\.com|startpage\.com|qwant\.com)$/)) return "search";
  if (is(/(^|\.)(facebook\.com|fb\.me|instagram\.com|t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|youtube\.com|tiktok\.com|reddit\.com|threads\.net|pinterest\.com)$/)) return "social";
  return "other-site";
}
