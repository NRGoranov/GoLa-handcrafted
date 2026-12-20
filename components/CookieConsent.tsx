"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cookieBannerCopy } from "@/lib/legal/copy";
import {
  OPEN_CONSENT_EVENT,
  readConsentChoice,
  writeConsentChoice,
  type ConsentChoice
} from "@/lib/legal/consent";
import type { Locale } from "@/lib/i18n";

function localeFromPath(pathname: string | null): Locale {
  return pathname?.startsWith("/bg") ? "bg" : "en";
}

export default function CookieConsent() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, show);
    if (!readConsentChoice()) setOpen(true);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, show);
  }, []);

  if (!open || pathname?.startsWith("/admin")) return null;

  const locale = localeFromPath(pathname);
  const copy = cookieBannerCopy(locale);

  const choose = (choice: ConsentChoice) => {
    writeConsentChoice(choice);
    setOpen(false);
  };

  return (
    <div className="fixed inset-x-2 bottom-2 z-[70] sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-24 sm:w-[min(22rem,calc(100%-2rem))]">
      <section
        aria-labelledby="cookie-consent-title"
        className="flex max-h-[min(70vh,24rem)] flex-col gap-3 overflow-y-auto rounded-2xl border border-ivory/15 bg-[#141414] p-4 shadow-luxury sm:gap-4 sm:p-5"
      >
        <div>
          <h2 id="cookie-consent-title" className="font-serif text-lg text-ivory sm:text-2xl">
            {copy.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-mist sm:mt-2 sm:text-sm">{copy.body}</p>
          <Link
            href={`/${locale}/cookies`}
            className="focus-ring mt-2 inline-flex text-sm text-caramel underline decoration-caramel/50 underline-offset-4"
          >
            {copy.policy}
          </Link>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <button
            type="button"
            className="focus-ring inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-ivory px-3 py-2 text-xs font-medium sm:px-5 sm:py-3 sm:text-sm text-ink transition-[background-color,transform] duration-100 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            onClick={() => choose("essential")}
          >
            {copy.reject}
          </button>
          <button
            type="button"
            className="focus-ring inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-caramel px-3 py-2 text-xs font-medium sm:px-5 sm:py-3 sm:text-sm text-ink transition-[background-color,transform] duration-100 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            onClick={() => choose("all")}
          >
            {copy.accept}
          </button>
        </div>
      </section>
    </div>
  );
}
