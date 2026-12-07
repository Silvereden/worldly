"use client";
import { useState } from "react";
import { BAC_CATEGORIES, CATEGORIES, type AppState, type Category } from "@/lib/types";
import type { GameConfig } from "./Game";
import { Avatar, Button, Card, CategoryChip, Screen } from "./ui";

export function GameSetup({ state, onStart, onCancel }: { state: AppState; onStart: (c: GameConfig) => void; onCancel: () => void }) {
  const [players, setPlayers] = useState<string[]>(state.members.map((m) => m.id));
  const [categories, setCategories] = useState<Category[]>([...CATEGORIES]);
  const [perPlayer, setPerPlayer] = useState(5);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <Screen title="Nouvelle partie" subtitle="Chaque joueur reçoit des questions à son niveau, domaine par domaine.">
      <div className="space-y-5">
        <Card>
          <h2 className="font-semibold">Qui joue ?</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {state.members.map((m) => {
              const on = players.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPlayers((prev) => toggle(prev, m.id))}
                  className={`flex min-h-14 items-center gap-3 rounded-2xl border px-3 text-left transition ${on ? "border-accent bg-accent/10" : "border-line"}`}
                >
                  <Avatar member={m} size={36} />
                  <span className="truncate font-medium">{m.nickname}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">Catégories</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <CategoryChip key={c} category={c} selected={categories.includes(c)} onClick={() => setCategories((prev) => toggle(prev, c))} />
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">Révisions du bac</h2>
          <p className="mt-1 text-sm text-muted">Spécialités de terminale, philosophie et français : des questions de niveau lycée, à cocher en plus ou à la place des catégories ci-dessus.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {BAC_CATEGORIES.map((c) => (
              <CategoryChip key={c} category={c} selected={categories.includes(c)} onClick={() => setCategories((prev) => toggle(prev, c))} />
            ))}
          </div>
          <div className="mt-3 flex gap-2 text-sm">
            <button type="button" className="rounded-full border border-line px-3 py-1.5 font-medium" onClick={() => setCategories([...BAC_CATEGORIES])}>
              Que le bac
            </button>
            <button type="button" className="rounded-full border border-line px-3 py-1.5 font-medium" onClick={() => setCategories([...CATEGORIES])}>
              Culture générale
            </button>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold">Questions par joueur</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[3, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={perPlayer === n}
                onClick={() => setPerPlayer(n)}
                className={`min-h-12 rounded-2xl border font-semibold transition ${perPlayer === n ? "border-accent bg-accent/10" : "border-line"}`}
              >
                {n}
              </button>
            ))}
          </div>
        </Card>

        <Button
          className="w-full"
          disabled={!players.length || !categories.length}
          onClick={() => onStart({ mode: "turns", playerIds: players, categories, perPlayer })}
        >
          C&apos;est parti !
        </Button>
        <Button variant="ghost" className="w-full" onClick={onCancel}>
          Retour
        </Button>
      </div>
    </Screen>
  );
}
