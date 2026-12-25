import { NextResponse } from "next/server";
import { recordSiteVisit } from "@/lib/analytics/visit-store";
import { isArrival } from "@/lib/analytics/arrival";
import { recordArrival } from "@/lib/analytics/arrival-store";
import { allowRequest, clientRateKey } from "@/lib/http/rate-limit";

const VISIT_COOKIE = "gola_visit_counted";
const VISIT_COOKIE_MAX_AGE = 60 * 60 * 12; // 12 hours — one count per browsing session

function visitCookieOptions(maxAge: number) {
  return {
    path: "/",
    maxAge,
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production"
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { path?: string; consent?: string; arrival?: string; event?: string };

    if (body.consent !== "all" || body.path?.startsWith("/admin")) {
      const response = NextResponse.json({ ok: true, counted: false });
      response.cookies.set(VISIT_COOKIE, "", visitCookieOptions(0));
      return response;
    }

    // A WhatsApp tap: counted by where the visit began, nothing else recorded.
    if (body.event === "whatsapp") {
      if (!isArrival(body.arrival) || !allowRequest(clientRateKey(req, "arrival"), 30, 60_000)) {
        return NextResponse.json({ ok: true, counted: false });
      }
      await recordArrival("whatsapp", body.arrival);
      return NextResponse.json({ ok: true, counted: true });
    }

    const cookieHeader = req.headers.get("cookie") ?? "";
    if (cookieHeader.includes(`${VISIT_COOKIE}=1`)) {
      return NextResponse.json({ ok: true, counted: false });
    }

    await recordSiteVisit();
    if (isArrival(body.arrival)) await recordArrival("visit", body.arrival);
    const response = NextResponse.json({ ok: true, counted: true });
    response.cookies.set(VISIT_COOKIE, "1", visitCookieOptions(VISIT_COOKIE_MAX_AGE));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to record visit.";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
