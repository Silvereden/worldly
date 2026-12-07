import Link from "next/link";
import { fr } from "@/i18n/fr";
import { formatDateFr } from "@/lib/date";
import type { LeaderSlot } from "@/server/data/wikidata";

const thumb = (url: string, w: number) => (url.includes("Special:FilePath") ? `${url}?width=${w}` : url);

/** Un poste de dirigeant (chef d'État ou de gouvernement) : la personne, ou « à vérifier », ou « non renseigné ». */
export function LeaderCard({ slot, lang, compact = false, both = false }: { slot: LeaderSlot; lang: string; compact?: boolean; both?: boolean }) {
  const role = both ? "Chef de l'État et du gouvernement" : fr.roles[slot.role];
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
          <span className="block truncate font-semibold">{l.name}</span>
          {l.start && !compact && <span className="block text-xs text-muted">Depuis le {formatDateFr(l.start)}</span>}
        </span>
      </Link>
    );
  }
  if (slot.status === "to_verify") {
    return (
      <div className="rounded-2xl border border-dashed border-line p-3">
        <span className="block text-xs text-muted">{role}</span>
        <span className="mt-1 inline-block rounded-full bg-[var(--partial-bg,#fbf0d9)] px-2 py-0.5 text-xs font-bold text-[#a86d00]">À vérifier</span>
        <span className="mt-1 block text-sm text-muted">
          Wikidata indique plusieurs personnes : {slot.candidates?.map((c) => c.name).join(", ")}. Il peut s&apos;agir d&apos;une fonction partagée ou de données en retard.
        </span>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed border-line p-3">
      <span className="block text-xs text-muted">{role}</span>
      <span className="block text-sm text-muted">Non renseigné dans Wikidata.</span>
    </div>
  );
}
