"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_CHANGED_EVENT, readConsentChoice, type ConsentChoice } from "@/lib/legal/consent";
import { arrivalKind } from "@/lib/analytics/arrival";

const arrival = () => arrivalKind(document.referrer, window.location.hostname);

export default function VisitTracker() {
  const pathname = usePathname();
  const skippedEssential = useRef(false);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const report = (choice: ConsentChoice | null) => {
      if (choice === "essential") {
        if (skippedEssential.current) return;
        skippedEssential.current = true;
      } else {
        skippedEssential.current = false;
      }
      if (choice !== "all" && choice !== "essential") return;
      void fetch("/api/analytics/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname, consent: choice, ...(choice === "all" ? { arrival: arrival() } : {}) }),
        keepalive: true
      }).catch(() => {});
    };

    report(readConsentChoice());

    const onChange = () => report(readConsentChoice());
    window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
  }, [pathname]);

  // A WhatsApp tap, counted once per page load and only with the counter accepted.
  useEffect(() => {
    let sent = false;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="https://wa.me/"]');
      if (!link || sent || readConsentChoice() !== "all") return;
      sent = true;
      void fetch("/api/analytics/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: "all", event: "whatsapp", arrival: arrival() }),
        keepalive: true
      }).catch(() => {});
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
