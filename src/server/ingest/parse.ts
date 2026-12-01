// Lecture des flux RSS 2.0, Atom et RSS 1.0 (RDF) : titre, lien, date, court résumé.
import { XMLParser } from "fast-xml-parser";

export type FeedItem = { title: string; url: string; summary: string; publishedAt: string | null };

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: true, htmlEntities: true, trimValues: true });

const arr = <T>(v: T | T[] | undefined): T[] => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);

function text(v: unknown): string {
  if (v === undefined || v === null) return "";
  // Élément répété (ex. plusieurs <link> dans un article Yabiladi) : on prend la première valeur non vide.
  if (Array.isArray(v)) return v.map(text).find((s) => s.trim()) ?? "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && v && "#text" in v) return String((v as Record<string, unknown>)["#text"] ?? "");
  return "";
}

function date(v: unknown): string | null {
  const s = text(v);
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function atomLink(v: unknown): string {
  const links = arr(v as Record<string, string> | Record<string, string>[]);
  const alt = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
  return alt?.["@_href"] ?? text(v);
}

export function parseFeed(xml: string): FeedItem[] {
  const doc = parser.parse(xml);
  if (doc.rss?.channel) {
    return arr(doc.rss.channel.item).map((i: Record<string, unknown>) => ({
      title: text(i.title),
      url: text(i.link) || (typeof i.guid === "string" && i.guid.startsWith("http") ? i.guid : text(i.guid)),
      summary: text(i.description),
      publishedAt: date(i.pubDate ?? i["dc:date"]),
    }));
  }
  if (doc.feed) {
    return arr(doc.feed.entry).map((e: Record<string, unknown>) => ({
      title: text(e.title),
      url: atomLink(e.link),
      summary: text(e.summary ?? e.content),
      publishedAt: date(e.published ?? e.updated),
    }));
  }
  const rdf = doc["rdf:RDF"];
  if (rdf) {
    return arr(rdf.item).map((i: Record<string, unknown>) => ({
      title: text(i.title),
      url: text(i.link),
      summary: text(i.description),
      publishedAt: date(i["dc:date"]),
    }));
  }
  throw new Error("Format de flux non reconnu");
}
