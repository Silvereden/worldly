import { NextResponse, type NextRequest } from "next/server";
import countries from "./data/countries.json";
import { DEFAULT_LOCALE, LOCALES } from "./i18n/config";

const ISO = new Set((countries as { iso: string }[]).map((c) => c.iso.toLowerCase()));

// Redirige les adresses sans langue (« / », « /pays/ke ») vers la langue de l'utilisateur.
// Une seule langue existe pour l'instant : le français.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) {
    // Les fiches sont rendues en flux : on refuse ici les adresses impossibles pour renvoyer un vrai code 404.
    const m = pathname.match(/^\/[a-z]{2}\/(pays|dirigeants|animaux|institutions)\/([^/]+)\/?$/);
    if (m && ((m[1] === "pays" && !ISO.has(m[2])) || (m[1] !== "pays" && !/^q\d+$/i.test(m[2])))) {
      request.nextUrl.pathname = `/${pathname.split("/")[1]}/introuvable`;
      return NextResponse.rewrite(request.nextUrl);
    }
    return;
  }
  request.nextUrl.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Ne s'applique ni aux fichiers internes, ni à l'API, ni aux fichiers statiques (drapeaux, icônes, service worker…).
  matcher: ["/((?!_next|api|flags|.*\\.[a-zA-Z0-9]+$).*)"],
};
