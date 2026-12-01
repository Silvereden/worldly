// Fonctions pures de normalisation des articles collectés (testables sans réseau).
import { createHash } from "node:crypto";

const TRACKING = /^(utm_|fbclid|gclid|mc_|at_|cmpid|ref$|xtor|ito$|ocid|maca$|traffic_source$)/i;

/** URL canonique : sans paramètres de suivi, sans ancre, sans « / » final. */
export function canonicalUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
    u.hostname = u.hostname.toLowerCase();
    const s = u.toString();
    return s.endsWith("/") && u.pathname !== "/" ? s.slice(0, -1) : s;
  } catch {
    return raw.trim();
  }
}

export const urlHash = (url: string) => createHash("sha256").update(canonicalUrl(url)).digest("hex");

export function stripHtml(html: string): string {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;|&rsquo;|&#8217;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

/** Court extrait uniquement (droit voisin des éditeurs : jamais l'article). */
export function shortExcerpt(text: string, max = 280): string | null {
  const t = stripHtml(text);
  if (!t) return null;
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)) + "…";
}

// Agences de presse mentionnées : sert à repérer les reprises d'une même dépêche (ARCHITECTURE §5.2).
const WIRES: [RegExp, string][] = [
  [/\bAgence France[- ]Presse\b|\(AFP\)|\bAFP\b/, "AFP"],
  [/\bReuters\b/, "Reuters"],
  [/\bAssociated Press\b|\(AP\)|\bAP\s*[—–-]/, "AP"],
  [/\bEFE\b/, "EFE"],
  [/\bANSA\b/, "ANSA"],
  [/\bdpa\b/, "dpa"],
  [/\bXinhua\b/, "Xinhua"],
  [/\bAnadolu\b/, "Anadolu"],
  [/\bKyodo\b/, "Kyodo"],
  [/\bTASS\b/, "TASS"],
  [/\bPress Trust of India\b|\(PTI\)/, "PTI"],
  [/\bBloomberg\b/, "Bloomberg"],
];

export function detectWire(text: string): string | null {
  for (const [re, name] of WIRES) if (re.test(text)) return name;
  return null;
}

export type CountryName = { iso: string; names: string[] };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Pays mentionnés (noms français et anglais, capitales). Les noms les plus longs sont testés en premier
 * et retirés du texte, pour que « Guinée-Bissau » ne compte pas aussi comme « Guinée ».
 * C'est une aide au regroupement, relue par un humain : des faux positifs restent possibles.
 */
export function buildCountryMatcher(countries: CountryName[]) {
  const pattern = (name: string) => {
    const n = escape(norm(name));
    // Arabe : prépositions et conjonctions collées au mot (و، ف، ب، ك، ل), et « لل » quand ل précède l'article « ال ».
    if (/[؀-ۿ]/.test(name)) {
      const withLam = name.startsWith("ال") ? `|${escape("لل" + norm(name).slice(2))}` : "";
      return `(^|[^\\p{L}])(?:[وفبكل]{0,2})(?:${n}${withLam})(?![\\p{L}])`;
    }
    return `(^|[^\\p{L}])${n}(?![\\p{L}])`;
  };
  const entries = countries
    .flatMap((c) => c.names.filter((n) => n.length >= 4 || /[؀-ۿ]/.test(n)).map((n) => ({ iso: c.iso, re: new RegExp(pattern(n), "gu"), len: n.length })))
    .sort((a, b) => b.len - a.len);
  return (text: string): string[] => {
    let t = norm(text);
    const found = new Set<string>();
    for (const e of entries) {
      if (e.re.test(t)) {
        found.add(e.iso);
        t = t.replace(e.re, "$1 ");
      }
      e.re.lastIndex = 0;
    }
    return [...found];
  };
}

/** Groupes de 3 mots du titre (pour la similarité de Jaccard entre titres). */
export function titleShingles(title: string): string[] {
  const words = norm(title).replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 2);
  const out = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) out.add(words.slice(i, i + 3).join(" "));
  return [...out];
}
