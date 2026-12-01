"use client";
import { useState } from "react";
import { uid } from "@/lib/random";
import { applyTheme, resetAll, update } from "@/lib/store";
import { CATEGORIES, CATEGORY_INFO, levelName, type AppState, type Member, type Reward } from "@/lib/types";
import { MemberForm } from "./MemberForm";
import { Avatar, Button, Card, Screen, SkillRadar } from "./ui";

function badges(m: Member) {
  return CATEGORIES.filter((c) => (m.skills[c].earnedBest ?? 0) >= 4).map((c) => `${m.skills[c].earnedBest >= 5 ? "Maître" : "Expert"} en ${CATEGORY_INFO[c].label}`);
}

export function Family({ state, onPlacement }: { state: AppState; onPlacement: (memberId: string) => void }) {
  const [editing, setEditing] = useState<Member | "new" | null>(null);

  if (editing) {
    return (
      <Screen title={editing === "new" ? "Nouveau membre" : editing.nickname}>
        <MemberForm member={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />
      </Screen>
    );
  }

  const treasure = state.members.reduce((t, m) => t + m.earned, 0);

  return (
    <Screen title={state.familyName || "Ma famille"} subtitle={`Trésor de la famille : ${treasure.toLocaleString("fr-FR")} ⭐`}>
      <div className="space-y-4">
        {state.members.map((m) => {
          const placed = CATEGORIES.every((c) => m.skills[c].placed);
          const b = badges(m);
          return (
            <Card key={m.id}>
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <Avatar member={m} />
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold">{m.nickname}</p>
                      <p className="text-sm text-muted">
                        ⭐ {m.points.toLocaleString("fr-FR")} points
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-1 text-sm">
                    {CATEGORIES.map((c) => (
                      <li key={c} className="flex justify-between gap-2">
                        <span className="truncate">
                          {CATEGORY_INFO[c].emoji} {CATEGORY_INFO[c].label}
                        </span>
                        <span className="shrink-0 text-muted">{levelName(m.skills[c].level)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="shrink-0">
                  <SkillRadar member={m} size={112} />
                </div>
              </div>
              {b.length > 0 && <p className="mt-3 text-sm font-medium text-gold">🏅 {b.join(" · ")}</p>}
              <div className="mt-4 flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={() => setEditing(m)}>
                  Modifier
                </Button>
                <Button variant={placed ? "ghost" : "primary"} className="flex-1" onClick={() => onPlacement(m.id)}>
                  {placed ? "Refaire la découverte" : "Partie de découverte"}
                </Button>
              </div>
            </Card>
          );
        })}
        <Button variant="secondary" className="w-full" onClick={() => setEditing("new")} disabled={state.members.length >= 8}>
          + Ajouter un membre
        </Button>

        <Rewards state={state} />
        <Settings state={state} />
      </div>
    </Screen>
  );
}

function Rewards({ state }: { state: AppState }) {
  const [label, setLabel] = useState("");
  const [cost, setCost] = useState(200);
  const [redeeming, setRedeeming] = useState<Reward | null>(null);
  const [done, setDone] = useState<string | null>(null);

  function add() {
    if (!label.trim() || cost <= 0) return;
    update((s) => ({ ...s, rewards: [...s.rewards, { id: uid(), label: label.trim(), cost }] }));
    setLabel("");
  }

  function redeem(r: Reward, m: Member) {
    update((s) => ({
      ...s,
      members: s.members.map((x) => (x.id === m.id ? { ...x, points: x.points - r.cost } : x)),
      redemptions: [{ id: uid(), date: new Date().toISOString(), memberId: m.id, rewardLabel: r.label, cost: r.cost }, ...s.redemptions].slice(0, 50),
    }));
    setRedeeming(null);
    setDone(`${m.nickname} a utilisé ${r.cost} points : « ${r.label} »`);
  }

  return (
    <Card>
      <h2 className="font-semibold">Récompenses de la famille</h2>
      <p className="mt-1 text-sm text-muted">
        Fixées par les parents. L&apos;app compte les points, la récompense se passe dans la vraie vie.
      </p>
      {done && <p className="mt-3 rounded-2xl bg-good-bg p-3 text-sm text-good">{done}</p>}
      <ul className="mt-4 space-y-2">
        {state.rewards.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{r.label}</span>
              <span className="shrink-0 text-sm text-muted">{r.cost} ⭐</span>
            </div>
            {redeeming?.id === r.id ? (
              <div className="mt-3">
                <p className="text-sm text-muted">Qui utilise ses points ?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {state.members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={m.points < r.cost}
                      onClick={() => redeem(r, m)}
                      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm disabled:opacity-35"
                    >
                      {m.avatar} {m.nickname} ({m.points})
                    </button>
                  ))}
                  <button type="button" onClick={() => setRedeeming(null)} className="px-3 py-2 text-sm text-muted">
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex gap-3 text-sm">
                <button type="button" className="font-medium text-accent" onClick={() => { setDone(null); setRedeeming(r); }}>
                  Utiliser
                </button>
                <button type="button" className="text-muted" onClick={() => update((s) => ({ ...s, rewards: s.rewards.filter((x) => x.id !== r.id) }))}>
                  Retirer
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={60}
          placeholder="Choisir le film du vendredi"
          aria-label="Nouvelle récompense"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-bg px-3 outline-none focus:border-accent"
        />
        <input
          type="number"
          min={10}
          step={10}
          value={cost}
          onChange={(e) => setCost(Math.max(0, Number(e.target.value)))}
          aria-label="Coût en points"
          className="h-12 w-20 rounded-2xl border border-line bg-bg px-2 text-center outline-none focus:border-accent"
        />
      </div>
      <Button variant="secondary" className="mt-2 w-full" disabled={!label.trim() || cost <= 0} onClick={add}>
        Ajouter la récompense
      </Button>
    </Card>
  );
}

function Settings({ state }: { state: AppState }) {
  const [confirmReset, setConfirmReset] = useState(false);

  function setTheme(theme: AppState["theme"]) {
    update((s) => ({ ...s, theme }));
    applyTheme(theme);
  }

  return (
    <Card>
      <h2 className="font-semibold">Réglages</h2>
      <p className="mt-4 text-sm font-medium text-muted">Thème</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {(
          [
            ["system", "Auto"],
            ["light", "Clair"],
            ["dark", "Sombre"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={state.theme === v}
            onClick={() => setTheme(v)}
            className={`min-h-11 rounded-2xl border text-sm font-medium ${state.theme === v ? "border-accent bg-accent/10" : "border-line"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <label className="mt-5 flex items-center justify-between gap-3">
        <span>
          <span className="block font-medium">Lecture automatique</span>
          <span className="block text-sm text-muted">Lit les questions à voix haute pour les 6-8 ans</span>
        </span>
        <input type="checkbox" className="size-6 accent-[var(--accent)]" checked={state.speech} onChange={(e) => update((s) => ({ ...s, speech: e.target.checked }))} />
      </label>
      <p className="mt-5 text-xs text-muted">
        Toutes les données restent sur cet appareil. Rien n&apos;est envoyé à un serveur.
      </p>
      {confirmReset ? (
        <div className="mt-3 rounded-2xl bg-bad-bg p-3">
          <p className="text-sm font-medium text-bad">Effacer la famille, les points et les niveaux de cet appareil ? C&apos;est définitif.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="danger" className="flex-1" onClick={() => { resetAll(); setConfirmReset(false); }}>
              Tout effacer
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmReset(false)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="ghost" className="mt-2 w-full text-bad" onClick={() => setConfirmReset(true)}>
          Effacer toutes les données
        </Button>
      )}
    </Card>
  );
}
