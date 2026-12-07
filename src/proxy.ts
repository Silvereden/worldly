import { NextResponse, type NextRequest } from "next/server";
import countries from "./data/countries.json";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "./i18n/config";

const ISO = new Set((countries as { iso: string }[]).map((c) => c.iso.toLowerCase()));

/** Langue choisie (cookie du sélecteur), sinon langue préférée du navigateur parmi les 6 langues de l'ONU. */
function preferredLocale(request: NextRequest) {
  const saved = request.cookies.get("worldly-lang")?.value;
  if (saved && isLocale(saved)) return saved;
  const accepted = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return accepted.find((a) => isLocale(a.lang))?.lang ?? DEFAULT_LOCALE;
}

// Redirige les adresses sans langue (« / », « /pays/ke ») vers la langue de l'utilisateur.
// Langues : les 6 langues officielles de l'ONU (src/i18n/config.ts).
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
  request.nextUrl.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Ne s'applique ni aux fichiers internes, ni à l'API, ni aux fichiers statiques (drapeaux, icônes, service worker…).
  matcher: ["/((?!_next|api|flags|.*\\.[a-zA-Z0-9]+$).*)"],
};
