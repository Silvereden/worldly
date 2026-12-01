"use client";
import { useState } from "react";
import { update, useAppState } from "@/lib/store";
import { CATEGORIES, type AppState } from "@/lib/types";
import { Family } from "./Family";
import { Game, PLACEMENT_PER_CATEGORY, type GameConfig, type GameSummary } from "./Game";
import { GameSetup } from "./GameSetup";
import { MemberForm } from "./MemberForm";
import { Results } from "./Results";
import { Avatar, Button, Card, Screen } from "./ui";

type View =
  | { name: "home" | "family" }
  | { name: "setup" }
  | { name: "game"; config: GameConfig; key: number }
  | { name: "results"; summary: GameSummary; config: GameConfig };

export function App() {
  const state = useAppState();
  const [view, setView] = useState<View>({ name: "home" });


  if (!state) return <div className="min-h-dvh" aria-busy />;
  if (!state.familyName || state.members.length === 0) return <Onboarding state={state} />;

  const play = (config: GameConfig) => setView({ name: "game", config, key: Date.now() });

  if (view.name === "setup") return <GameSetup state={state} onStart={play} onCancel={() => setView({ name: "home" })} />;
  if (view.name === "game")
    return (
      <Game
        key={view.key}
        state={state}
        config={view.config}
        onFinish={(summary) => setView({ name: "results", summary, config: view.config })}
        onQuit={() => setView({ name: view.config.mode === "placement" ? "family" : "home" })}
      />
    );
  if (view.name === "results")
    return (
      <Results
        state={state}
        summary={view.summary}
        onReplay={() => play(view.config)}
        onDone={() => setView({ name: view.summary.mode === "placement" ? "family" : "home" })}
      />
    );

  const placement = (memberId: string) => play({ mode: "placement", playerIds: [memberId], categories: [...CATEGORIES], perPlayer: 0 });

  return (
    <>
      <div className="mx-auto w-full max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div role="tablist" aria-label="Jeu en famille" className="grid grid-cols-2 rounded-2xl bg-surface-2 p-1">
          {(
            [
              ["home", "🎲 Jouer"],
              ["family", "👨‍👩‍👧 Famille"],
            ] as const
          ).map(([name, label]) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={view.name === name}
              onClick={() => setView({ name })}
              className={`min-h-11 rounded-xl text-sm font-semibold transition ${view.name === name ? "bg-surface text-ink shadow-sm" : "text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {view.name === "home" ? (
        <Home state={state} onNewGame={() => setView({ name: "setup" })} onPlacement={placement} />
      ) : (
        <Family state={state} onPlacement={placement} />
      )}
    </>
  );
}

function Home({ state, onNewGame, onPlacement }: { state: AppState; onNewGame: () => void; onPlacement: (id: string) => void }) {
  const treasure = state.members.reduce((t, m) => t + m.earned, 0);
  const notPlaced = state.members.filter((m) => !CATEGORIES.every((c) => m.skills[c].placed));
  const last = state.history.find((h) => h.mode === "turns");

  return (
    <Screen title="Jouer en famille" subtitle="Le jeu de culture générale où chacun joue à son niveau.">
      <div className="space-y-4">
        <Card className="text-center">
          <p className="text-sm text-muted">Trésor de la famille</p>
          <p className="font-display text-5xl font-semibold">{treasure.toLocaleString("fr-FR")} ⭐</p>
          <div className="mt-4 flex justify-center -space-x-2">
            {state.members.map((m) => (
              <span key={m.id} className="rounded-full ring-4 ring-surface" title={m.nickname}>
                <Avatar member={m} size={44} />
              </span>
            ))}
          </div>
        </Card>

        <Button className="min-h-16 w-full text-lg" onClick={onNewGame}>
          🎲 Nouvelle partie
        </Button>

        {notPlaced.length > 0 && (
          <Card>
            <h2 className="font-semibold">Trouver le bon niveau</h2>
            <p className="mt-1 text-sm text-muted">
              {PLACEMENT_PER_CATEGORY} questions par domaine (environ 3 minutes) pour que chacun reçoive tout de suite des questions à sa mesure, même s&apos;il est en avance dans un domaine.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {notPlaced.map((m) => (
                <button key={m.id} type="button" onClick={() => onPlacement(m.id)} className="flex items-center gap-2 rounded-2xl border border-line px-3 py-2 font-medium hover:border-accent">
                  <Avatar member={m} size={28} /> {m.nickname}
                </button>
              ))}
            </div>
          </Card>
        )}

        {last && (
          <Card>
            <h2 className="font-semibold">Dernière partie</h2>
            <p className="text-sm text-muted">{new Date(last.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</p>
            <ul className="mt-3 space-y-2">
              {[...last.players]
                .sort((a, b) => b.points - a.points)
                .map((p) => {
                  const m = state.members.find((x) => x.id === p.memberId);
                  if (!m) return null;
                  return (
                    <li key={p.memberId} className="flex items-center gap-3">
                      <Avatar member={m} size={32} />
                      <span className="flex-1">{m.nickname}</span>
                      <span className="text-sm text-muted">
                        {p.correct}/{p.total}
                      </span>
                      <span className="w-16 text-right font-semibold">+{p.points} ⭐</span>
                    </li>
                  );
                })}
            </ul>
          </Card>
        )}
      </div>
    </Screen>
  );
}

function Onboarding({ state }: { state: AppState }) {
  const [name, setName] = useState(state.familyName);
  const [adding, setAdding] = useState(false);
  const [named, setNamed] = useState(Boolean(state.familyName));

  if (!named) {
    return (
      <Screen title="Bienvenue sur Worldly" subtitle="Un jeu de questions où parents et enfants jouent à armes égales : chacun reçoit des questions à son niveau, domaine par domaine.">
        <Card>
          <label htmlFor="family" className="block font-medium">
            Comment s&apos;appelle votre famille ?
          </label>
          <input
            id="family"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
            placeholder="Famille Martin"
            className="mt-3 h-12 w-full rounded-2xl border border-line bg-bg px-4 text-lg outline-none focus:border-accent"
          />
          <Button
            className="mt-4 w-full"
            disabled={!name.trim()}
            onClick={() => {
              update((s) => ({ ...s, familyName: name.trim() }));
              setNamed(true);
            }}
          >
            Continuer
          </Button>
        </Card>
        <p className="mt-4 text-center text-xs text-muted">Aucun compte nécessaire. Tout reste sur cet appareil.</p>
      </Screen>
    );
  }

  if (adding || state.members.length === 0) {
    return (
      <Screen title={state.members.length ? "Un membre de plus" : "Qui va jouer ?"} subtitle="Ajoute les membres de la famille un par un.">
        <MemberForm onDone={() => setAdding(false)} />
      </Screen>
    );
  }

  return null;
}
