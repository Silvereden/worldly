import "server-only";

// En-tête d'identification demandé par Wikimedia et recommandé par les autres fournisseurs publics.
export const USER_AGENT = "Worldly/0.1 (educational app; https://github.com)";

export async function getJson<T>(url: string, init?: RequestInit, timeoutMs = 20000): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} a répondu ${res.status}`);
  return (await res.json()) as T;
}

/** Retire les balises HTML et décode les entités courantes. */
export function htmlToText(html: string) {
  return html
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}
