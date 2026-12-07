import Link from "next/link";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT } from "@/i18n/t";
import { formatDate } from "@/lib/date";
import type { LeaderSlot } from "@/server/data/wikidata";

const thumb = (url: string, w: number) => (url.includes("Special:FilePath") ? `${url}?width=${w}` : url);

/** Un poste de dirigeant (chef d'État ou de gouvernement) : la personne, ou « à vérifier », ou « non renseigné ». */
export function LeaderCard({ slot, lang: rawLang, compact = false, both = false }: { slot: LeaderSlot; lang: string; compact?: boolean; both?: boolean }) {
  const lang = asLocale(rawLang);
  const t = getT(lang);
  const role = t(both ? "Chef de l'État et du gouvernement" : fr.roles[slot.role]);
  // Les noms viennent de la copie Wikidata (libellés français). Les traduire carte par carte saturait Wikidata
  // pendant la construction (erreur 429) : ils seront précalculés dans les six langues, comme les noms de pays.
  const nameOf = (_qid: string, fallback: string) => fallback;

  if (slot.status === "ok" && slot.leader) {
    const l = slot.leader;
    return (
      <Link href={`/${lang}/dirigeants/${l.qid.toLowerCase()}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
        {l.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(l.image, 96)} alt="" loading="lazy" className={`${compact ? "size-11" : "size-14"} shrink-0 rounded-full object-cover`} />
        ) : (
          <span className={`${compact ? "size-11" : "size-14"} shrink-0 rounded-full bg-surface-2`} aria-hidden />
        )}
        <span className="min-w-0">
          <span className="block text-xs text-muted">{role}</span>
          <span className="block truncate font-semibold">{nameOf(l.qid, l.name)}</span>
          {l.start && !compact && <span className="block text-xs text-muted">{t("Depuis le {date}", { date: formatDate(l.start, lang) })}</span>}
        </span>
      </Link>
    );
  }
  if (slot.status === "to_verify") {
    return (
      <div className="rounded-2xl border border-dashed border-line p-3">
        <span className="block text-xs text-muted">{role}</span>
        <span className="mt-1 inline-block rounded-full bg-[var(--partial-bg,#fbf0d9)] px-2 py-0.5 text-xs font-bold text-[#a86d00]">{t("À vérifier")}</span>
        <span className="mt-1 block text-sm text-muted">
          {t("Wikidata indique plusieurs personnes : {names}. Il peut s'agir d'une fonction partagée ou de données en retard.", {
            names: (slot.candidates ?? []).map((c) => nameOf(c.qid, c.name)).join(", "),
          })}
        </span>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed border-line p-3">
      <span className="block text-xs text-muted">{role}</span>
      <span className="block text-sm text-muted">{t("Non renseigné dans Wikidata.")}</span>
    </div>
  );
}
