"use client";
import { ALL_CATEGORIES, CATEGORIES, CATEGORY_INFO, levelName, type AppState } from "@/lib/types";
import type { GameSummary } from "./Game";
import { Avatar, Button, Card, Screen } from "./ui";

export function Results({ state, summary, onDone, onReplay }: { state: AppState; summary: GameSummary; onDone: () => void; onReplay: () => void }) {
  const ranked = [...summary.players].sort((a, b) => b.points - a.points);
  const treasure = state.members.reduce((t, m) => t + m.earned, 0);
  const placement = summary.mode === "placement";

  return (
    <Screen title={placement ? "Niveaux trouvés !" : "Résultats"} subtitle={placement ? "Les prochaines questions seront à ce niveau, domaine par domaine." : undefined}>
      <div className="space-y-4">
        {ranked.map((p, i) => {
          const m = state.members.find((x) => x.id === p.memberId);
          if (!m) return null;
          return (
            <Card key={p.memberId} className="anim-pop">
              <div className="flex items-center gap-3">
                {!placement && ranked.length > 1 && <span className="w-6 text-center text-xl">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>}
                <Avatar member={m} />
                <div className="flex-1">
                  <p className="font-semibold">{m.nickname}</p>
                  <p className="text-sm text-muted">
                    {p.correct} bonne{p.correct > 1 ? "s" : ""} réponse{p.correct > 1 ? "s" : ""} sur {p.total}
                  </p>
                </div>
                <p className="font-display text-2xl font-semibold">+{p.points} ⭐</p>
              </div>
              <ul className="mt-4 space-y-1 text-sm">
                {(placement ? CATEGORIES : ALL_CATEGORIES).map((c) => {
                  const before = p.startLevels[c];
                  const now = m.skills[c].level;
                  if (!placement && before === now) return null;
                  return (
                    <li key={c} className="flex justify-between">
                      <span>
                        {CATEGORY_INFO[c].emoji} {CATEGORY_INFO[c].label}
                      </span>
                      <span className={now > before ? "font-semibold text-good" : now < before ? "text-muted" : ""}>
                        {placement ? levelName(now) : `${levelName(before)} → ${levelName(now)}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {p.levelUps.length > 0 && (
                <p className="mt-3 text-sm font-semibold text-gold">
                  🏅 {p.levelUps.map((l) => `${levelName(l.level)} en ${CATEGORY_INFO[l.category].label}`).join(" · ")}
                </p>
              )}
            </Card>
          );
        })}

        <Card className="text-center">
          <p className="text-sm text-muted">Trésor de la famille</p>
          <p className="font-display text-4xl font-semibold">{treasure.toLocaleString("fr-FR")} ⭐</p>
        </Card>

        {!placement && (
          <Button className="w-full" onClick={onReplay}>
            Rejouer
          </Button>
        )}
        <Button variant={placement ? "primary" : "secondary"} className="w-full" onClick={onDone}>
          Terminer
        </Button>
      </div>
    </Screen>
  );
}
