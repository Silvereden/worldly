import "server-only";
import { cacheLife } from "next/cache";
import { getJson, htmlToText } from "./http";

// Wikipédia en français (licence CC BY-SA 4.0 : l'attribution et le lien sont affichés partout).
export const WIKI_LICENSE = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr" };

export type OnThisDayEvent = { year: number; text: string; link?: { title: string; url: string } };

type FeedPage = { titles?: { normalized?: string }; content_urls?: { desktop?: { page?: string } } };

/** « Ce jour-là » : sélection de Wikipédia pour un jour donné (API Wikimedia Feed). */
export async function getOnThisDay(month: number, day: number): Promise<OnThisDayEvent[]> {
  "use cache";
  cacheLife("days");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const data = await getJson<{ selected?: { text: string; year: number; pages?: FeedPage[] }[] }>(
    `https://api.wikimedia.org/feed/v1/wikipedia/fr/onthisday/selected/${mm}/${dd}`,
  );
  return (data.selected ?? [])
    .map((e) => {
      const page = e.pages?.[0];
      const url = page?.content_urls?.desktop?.page;
      return {
        year: e.year,
        text: e.text.charAt(0).toUpperCase() + e.text.slice(1),
        link: url ? { title: page?.titles?.normalized ?? url, url } : undefined,
      };
    })
    .sort((a, b) => b.year - a.year);
}

export type Anecdote = { text: string; link?: { title: string; url: string } };

const ANECDOTES_PAGE = "Wikipédia:Le saviez-vous ?/Anecdotes sur l'accueil";
export const ANECDOTES_URL = "https://fr.wikipedia.org/wiki/" + encodeURIComponent(ANECDOTES_PAGE.replace(/ /g, "_"));

/**
 * « Le saviez-vous ? » de Wikipédia : anecdotes vérifiées par la communauté et renouvelées régulièrement.
 * Le lien en gras de chaque anecdote pointe vers l'article qui la source.
 */
export async function getAnecdotes(): Promise<Anecdote[]> {
  "use cache";
  cacheLife("hours");
  const data = await getJson<{ parse?: { text?: string } }>(
    "https://fr.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&prop=text&page=" + encodeURIComponent(ANECDOTES_PAGE),
  );
  const html = data.parse?.text ?? "";
  const items = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  return items
    .map((li) => {
      const bold = li.match(/<b>\s*<a[^>]*href="\/wiki\/([^"#]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/b>/);
      const text = htmlToText(li).replace(/\s*\((photo|illustration|image|ci-contre)\)/gi, "");
      return {
        text,
        link: bold ? { title: htmlToText(bold[2]), url: "https://fr.wikipedia.org/wiki/" + bold[1] } : undefined,
      };
    })
    .filter((a) => a.text.length > 40 && a.text.length < 500);
}

export type WikiSummary = { title: string; extract: string; url: string; thumbnail?: string };

/** Résumé d'un article de Wikipédia en français. */
export async function getWikiSummary(title: string): Promise<WikiSummary | null> {
  "use cache";
  cacheLife("days");
  try {
    const d = await getJson<{ title: string; extract: string; content_urls?: { desktop?: { page?: string } }; thumbnail?: { source: string } }>(
      "https://fr.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")),
    );
    return { title: d.title, extract: d.extract, url: d.content_urls?.desktop?.page ?? "https://fr.wikipedia.org/wiki/" + encodeURIComponent(title), thumbnail: d.thumbnail?.source };
  } catch {
    return null;
  }
}

export type ImageCredit = { author?: string; license?: string; licenseUrl?: string; pageUrl: string };

/** Auteur et licence d'une image de Wikimedia Commons (obligatoires pour l'afficher). */
export async function getImageCredit(fileUrl: string): Promise<ImageCredit | null> {
  "use cache";
  cacheLife("days");
  const name = decodeURIComponent(fileUrl.split("Special:FilePath/")[1] ?? "").replace(/_/g, " ");
  if (!name) return null;
  try {
    const d = await getJson<{ query?: { pages?: Record<string, { imageinfo?: { extmetadata?: Record<string, { value: string }> }[] }> } }>(
      "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl&titles=" +
        encodeURIComponent("File:" + name),
    );
    const meta = Object.values(d.query?.pages ?? {})[0]?.imageinfo?.[0]?.extmetadata ?? {};
    return {
      author: meta.Artist ? htmlToText(meta.Artist.value) : undefined,
      license: meta.LicenseShortName?.value,
      licenseUrl: meta.LicenseUrl?.value,
      pageUrl: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(name.replace(/ /g, "_")),
    };
  } catch {
    return null;
  }
}

export type WikiSection = { title: string; anchor: string; level: number };

/** Plan d'un article de Wikipédia (titres de sections), pour orienter vers les bonnes parties de l'article. */
export async function getWikiSections(title: string): Promise<WikiSection[]> {
  "use cache";
  cacheLife("days");
  try {
    const d = await getJson<{ parse?: { sections?: { line: string; anchor: string; toclevel: number }[] } }>(
      "https://fr.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&prop=sections&redirects=1&page=" + encodeURIComponent(title),
    );
    return (d.parse?.sections ?? []).map((s) => ({ title: htmlToText(s.line), anchor: s.anchor, level: s.toclevel }));
  } catch {
    return [];
  }
}
