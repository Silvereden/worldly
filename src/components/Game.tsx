"use client";
import { useState } from "react";
import { makeQuestion } from "@/lib/questions";
import { shuffle, uid } from "@/lib/random";
import { answerPoints, POINTS } from "@/lib/scoring";
import { updateSkill } from "@/lib/skills";
import { speak, stopSpeaking, canSpeak } from "@/lib/speech";
import { update } from "@/lib/store";
import { ALL_CATEGORIES, CATEGORIES, CATEGORY_INFO, levelName, type AppState, type Category, type GameRecord, type Member, type Question } from "@/lib/types";
import { Avatar, Button, Card } from "./ui";

export type GameConfig = {
  mode: "turns" | "placement";
  playerIds: string[];
  categories: Category[];
  perPlayer: number;
};

export type PlayerSummary = {
  memberId: string;
  points: number;
  correct: number;
  total: number;
  startLevels: Record<Category, number>;
  levelUps: { category: Category; level: number }[];
};

export type GameSummary = { record: GameRecord; players: PlayerSummary[]; mode: GameConfig["mode"] };

type Turn = { memberId: string; category: Category };
type Outcome = { correct: boolean; points: number; levelUp: { category: Category; level: number } | null; chosen: number };

// 7 domaines × 4 questions = 28 questions pour la partie de découverte.
export const PLACEMENT_PER_CATEGORY = 4;

function buildTurns(config: GameConfig): Turn[] {
  if (config.mode === "placement") {
    return CATEGORIES.flatMap((category) =>
      Array.from({ length: PLACEMENT_PER_CATEGORY }, () => ({ memberId: config.playerIds[0], category })),
    );
  }
  // Chaque joueur fait le tour des catégories choisies dans un ordre mélangé, pour varier.
  const cycles = new Map(config.playerIds.map((id) => [id, [] as Category[]]));
  const turns: Turn[] = [];
  for (let r = 0; r < config.perPlayer; r++) {
    for (const id of config.playerIds) {
      const cycle = cycles.get(id)!;
      if (!cycle.length) cycle.push(...shuffle(config.categories));
      turns.push({ memberId: id, category: cycle.shift()! });
    }
  }
  return turns;
}

// Espace insécable avant ? ! : ; (typographie française), pour éviter un « ? » seul en début de ligne.
const frenchSpacing = (t: string) => t.replace(/ ([?!:;])/g, " $1");

function speechText(q: Question) {
  const subject = (q.subject ?? "")
    .replace(/×/g, " fois ")
    .replace(/÷/g, " divisé par ")
    .replace(/−/g, " moins ")
    .replace(/²/g, " au carré");
  return `${q.prompt} ${subject}. ${q.choices.join(", ")}.`;
}

export function Game({ state, config, onFinish, onQuit }: { state: AppState; config: GameConfig; onFinish: (s: GameSummary) => void; onQuit: () => void }) {
  const [turns] = useState(() => buildTurns(config));
  const [index, setIndex] = useState(0);
  const [used] = useState(() => new Set<string>());
  const [phase, setPhase] = useState<"handoff" | "question" | "feedback">(() => (config.mode === "placement" ? "question" : "handoff"));
  const [bonus, setBonus] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [summary, setSummary] = useState<Record<string, PlayerSummary>>(() =>
    Object.fromEntries(
      config.playerIds.map((id) => {
        const m = state.members.find((x) => x.id === id)!;
        return [id, { memberId: id, points: 0, correct: 0, total: 0, levelUps: [], startLevels: Object.fromEntries(ALL_CATEGORIES.map((c) => [c, m.skills[c].level])) as Record<Category, number> }];
      }),
    ),
  );
  const [streaks, setStreaks] = useState<Record<string, number>>({});
  const [question, setQuestion] = useState<Question | null>(() => (config.mode === "placement" ? createQuestion(0, false) : null));

  const turn = turns[index];
  const member = state.members.find((m) => m.id === turn.memberId);

  function createQuestion(i: number, isBonus: boolean) {
    const t = turns[i];
    const m = state.members.find((x) => x.id === t.memberId)!;
    const avoid = new Set([...used, ...m.recent]);
    const q = makeQuestion(t.category, m.skills[t.category].level + (isBonus ? 1 : 0), avoid);
    used.add(q.ref);
    return q;
  }

  function start(isBonus: boolean) {
    const q = createQuestion(index, isBonus);
    setBonus(isBonus);
    setQuestion(q);
    setOutcome(null);
    setPhase("question");
    if (state.speech && member && !member.isAdult && member.ageBand === 1) speak(speechText(q));
  }

  function answer(choice: number) {
    if (!question || !member || outcome) return;
    stopSpeaking();
    const correct = choice === question.answerIndex;
    const placement = config.mode === "placement";
    const streak = correct ? (streaks[member.id] ?? 0) + 1 : 0;
    let points = answerPoints(correct, bonus, streak);
    const before = member.skills[turn.category];
    let after = updateSkill(before, question.level, correct, placement);
    const isLastPlacement = placement && (index === turns.length - 1 || turns[index + 1].category !== turn.category);
    if (isLastPlacement) after = { ...after, placed: true };
    const levelUp = !placement && after.best > before.best ? { category: turn.category, level: after.best } : null;
    if (levelUp) points += POINTS.levelUp;

    update((s) => ({
      ...s,
      members: s.members.map((m) =>
        m.id === member.id
          ? {
              ...m,
              skills: { ...m.skills, [turn.category]: after },
              points: m.points + points,
              earned: m.earned + points,
              recent: [question.ref, ...m.recent.filter((r) => r !== question.ref)].slice(0, 60),
            }
          : m,
      ),
    }));
    setStreaks({ ...streaks, [member.id]: streak });
    setSummary((prev) => {
      const p = prev[member.id];
      return {
        ...prev,
        [member.id]: {
          ...p,
          points: p.points + points,
          correct: p.correct + (correct ? 1 : 0),
          total: p.total + 1,
          levelUps: levelUp ? [...p.levelUps, levelUp] : p.levelUps,
        },
      };
    });
    setOutcome({ correct, points, levelUp, chosen: choice });
    setPhase("feedback");
  }

  function next() {
    stopSpeaking();
    if (index === turns.length - 1) {
      const players = Object.values(summary);
      const record: GameRecord = {
        id: uid(),
        date: new Date().toISOString(),
        mode: config.mode,
        players: players.map(({ memberId, points, correct, total }) => ({ memberId, points, correct, total })),
      };
      update((s) => ({ ...s, history: [record, ...s.history].slice(0, 100) }));
      onFinish({ record, players, mode: config.mode });
      return;
    }
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setOutcome(null);
    if (config.mode === "placement") {
      setBonus(false);
      setQuestion(createQuestion(nextIndex, false));
      setPhase("question");
    } else {
      setQuestion(null);
      setPhase("handoff");
    }
  }

  if (!member) {
    // Le profil a été supprimé pendant la partie (autre onglet) : on sort proprement.
    return (
      <div className="mx-auto max-w-xl p-6">
        <p>Ce joueur n&apos;existe plus.</p>
        <Button className="mt-4" onClick={onQuit}>Retour</Button>
      </div>
    );
  }

  const skill = member.skills[turn.category];
  const info = CATEGORY_INFO[turn.category];
  const nextTurn = turns[index + 1];
  const nextMember = nextTurn && state.members.find((m) => m.id === nextTurn.memberId);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => setConfirmQuit(true)} className="rounded-xl px-3 py-2 text-sm text-muted hover:bg-surface-2">
          ✕ Quitter
        </button>
        <span className="text-sm tabular-nums text-muted">
          {config.mode === "placement" ? "Partie de découverte · " : ""}
          {index + 1} / {turns.length}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(index / turns.length) * 100}%` }} />
      </div>

      {confirmQuit && (
        <Card className="mt-4">
          <p className="font-medium">Quitter la partie ?</p>
          <p className="mt-1 text-sm text-muted">Les points et les niveaux déjà gagnés sont conservés.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="danger" className="flex-1" onClick={() => { stopSpeaking(); onQuit(); }}>Quitter</Button>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmQuit(false)}>Continuer</Button>
          </div>
        </Card>
      )}

      {phase === "handoff" && (
        <div key={`h${index}`} className="anim-pop flex flex-1 flex-col items-center justify-center text-center">
          <Avatar member={member} size={96} />
          <h1 className="mt-5 font-display text-4xl font-semibold">Au tour de {member.nickname} !</h1>
          <p className="mt-3 text-muted">
            <span aria-hidden>{info.emoji}</span> {info.label} · niveau {levelName(skill.level)}
          </p>
          <p className="mt-1 text-sm text-muted">⭐ {summary[member.id].points} points dans cette partie</p>
          <div className="mt-10 w-full space-y-3">
            <Button className="w-full" onClick={() => start(false)}>
              Question normale · +{POINTS.correct}
            </Button>
            <Button variant="secondary" className="w-full" disabled={skill.level >= 5} onClick={() => start(true)}>
              ⚡ Question bonus · niveau au-dessus · +{POINTS.bonusCorrect}
            </Button>
            <p className="text-xs text-muted">
              {skill.level >= 5 ? "Déjà au niveau maximum dans ce domaine !" : "Question bonus : points doublés si c'est juste, rien de perdu si c'est faux."}
            </p>
          </div>
        </div>
      )}

      {phase !== "handoff" && question && (
        <div key={`q${index}`} className="anim-pop flex flex-1 flex-col">
          <div className="mt-6 flex items-center gap-3">
            <Avatar member={member} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{member.nickname}</p>
              <p className="text-xs" style={{ color: info.color }}>
                {info.emoji} {info.label} · {question.notion ?? levelName(question.level)}
                {bonus && " · ⚡ bonus"}
              </p>
            </div>
            {canSpeak() && (
              <button type="button" onClick={() => speak(speechText(question))} className="rounded-xl border border-line px-3 py-2 text-sm" aria-label="Lire la question à voix haute">
                🔊
              </button>
            )}
          </div>

          <Card className="mt-4 text-center">
            <p className="text-lg text-muted">{frenchSpacing(question.prompt)}</p>
            {question.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={question.image} alt="Photo à identifier" className="mx-auto mt-4 h-48 w-full max-w-sm rounded-2xl border border-line bg-surface-2 object-cover" />
            )}
            {question.flagIso && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/flags/${question.flagIso}.svg`} alt="Drapeau à identifier" className="mx-auto mt-4 h-32 w-auto rounded-lg border border-line shadow-sm" />
            )}
            {question.subject && <p className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">{question.subject}</p>}
          </Card>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {question.choices.map((choice, i) => {
              const cls =
                phase === "feedback"
                  ? i === question.answerIndex
                    ? "border-good bg-good-bg"
                    : i === outcome?.chosen
                      ? "border-bad bg-bad-bg"
                      : "border-line opacity-50"
                  : "border-line bg-surface hover:border-accent";
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={phase === "feedback"}
                  onClick={() => answer(i)}
                  className={`min-h-14 rounded-2xl border-2 px-4 py-3 text-lg font-semibold transition active:scale-[0.98] ${cls}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>

          {phase === "feedback" && outcome && (
            <div className="anim-pop mt-5 space-y-3">
              <Card className={outcome.correct ? "border-good" : "border-bad"}>
                <p className={`font-display text-2xl font-semibold ${outcome.correct ? "text-good" : "text-bad"}`}>
                  {outcome.correct ? `Bravo ! +${outcome.points} ⭐` : "Pas cette fois !"}
                </p>
                {!outcome.correct && (
                  <p className="mt-1">
                    La bonne réponse : <strong>{question.choices[question.answerIndex]}</strong>
                  </p>
                )}
                <p className="mt-2 text-muted">{question.explanation}</p>
                {question.source && (
                  <a href={question.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline">
                    Source : {question.source.label}
                  </a>
                )}
              </Card>
              {outcome.levelUp && (
                <Card className="border-gold">
                  <p className="font-semibold text-gold">
                    🏅 Nouveau niveau en {CATEGORY_INFO[outcome.levelUp.category].label} : {levelName(outcome.levelUp.level)} ! +{POINTS.levelUp} ⭐
                  </p>
                </Card>
              )}
              <Button className="w-full" onClick={next}>
                {index === turns.length - 1
                  ? "Voir les résultats"
                  : config.mode === "turns" && nextMember && nextMember.id !== member.id
                    ? `Passer le téléphone à ${nextMember.nickname} ▸`
                    : "Question suivante ▸"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function memberById(state: AppState, id: string): Member | undefined {
  return state.members.find((m) => m.id === id);
}
