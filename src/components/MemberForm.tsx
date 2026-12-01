"use client";
import { useState } from "react";
import { AVATARS, newMember, update, useAppState } from "@/lib/store";
import { setSkillLevel } from "@/lib/skills";
import { CATEGORIES, CATEGORY_INFO, LEVELS, levelName, type Member } from "@/lib/types";
import { Avatar, Button, Card, Stepper } from "./ui";

/** Ajout ou modification d'un membre. Le parent peut régler le niveau de chaque domaine. */
export function MemberForm({ member, onDone }: { member?: Member; onDone: () => void }) {
  const [nickname, setNickname] = useState(member?.nickname ?? "");
  const app = useAppState();
  const [avatar, setAvatar] = useState(
    () => member?.avatar ?? AVATARS.find((a) => !app?.members.some((m) => m.avatar === a)) ?? AVATARS[0],
  );
  const [ageBand, setAgeBand] = useState(member?.ageBand ?? 2);
  const [isAdult, setIsAdult] = useState(member?.isAdult ?? false);
  const [levels, setLevels] = useState(() =>
    Object.fromEntries(CATEGORIES.map((c) => [c, member?.skills[c].level ?? 0])),
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const valid = nickname.trim().length > 0 && nickname.trim().length <= 20;

  function save() {
    if (!valid) return;
    update((s) => {
      if (!member) {
        return { ...s, members: [...s.members, newMember(nickname, avatar, isAdult ? 5 : ageBand, isAdult)] };
      }
      return {
        ...s,
        members: s.members.map((m) => {
          if (m.id !== member.id) return m;
          const skills = { ...m.skills };
          for (const c of CATEGORIES) {
            if (levels[c] !== m.skills[c].level) skills[c] = setSkillLevel(m.skills[c], levels[c]);
          }
          return { ...m, nickname: nickname.trim(), avatar, isAdult, ageBand: isAdult ? 5 : ageBand, skills };
        }),
      };
    });
    onDone();
  }

  function remove() {
    if (!member) return;
    update((s) => ({ ...s, members: s.members.filter((m) => m.id !== member.id) }));
    onDone();
  }

  return (
    <div className="space-y-5">
      <Card>
        <label className="block text-sm font-medium text-muted" htmlFor="nickname">
          Prénom ou pseudo
        </label>
        <input
          id="nickname"
          value={nickname}
          maxLength={20}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Léa"
          autoComplete="off"
          className="mt-2 h-12 w-full rounded-2xl border border-line bg-bg px-4 text-lg outline-none focus:border-accent"
        />
        <p className="mt-2 text-xs text-muted">Pas besoin du vrai nom : un pseudo suffit.</p>

        <p className="mt-5 text-sm font-medium text-muted">Avatar</p>
        <div className="mt-2 grid grid-cols-6 gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAvatar(a)}
              aria-pressed={avatar === a}
              aria-label={`Avatar ${a}`}
              className={`flex aspect-square items-center justify-center rounded-2xl text-2xl transition ${avatar === a ? "bg-accent/15 ring-2 ring-accent" : "bg-surface-2"}`}
            >
              {a}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <span className="font-medium">C&apos;est un adulte</span>
          <button
            type="button"
            role="switch"
            aria-label="C'est un adulte"
            aria-checked={isAdult}
            onClick={() => setIsAdult(!isAdult)}
            className={`h-8 w-14 rounded-full p-1 transition ${isAdult ? "bg-accent" : "bg-surface-2"}`}
          >
            <span className={`block size-6 rounded-full bg-white shadow transition ${isAdult ? "translate-x-6" : ""}`} />
          </button>
        </div>
        {!isAdult && (
          <>
            <p className="mt-5 text-sm font-medium text-muted">Âge (sert de point de départ)</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {LEVELS.slice(0, 4).map((l) => (
                <button
                  key={l.level}
                  type="button"
                  onClick={() => setAgeBand(l.level)}
                  aria-pressed={ageBand === l.level}
                  className={`min-h-12 rounded-2xl border px-3 text-left transition ${ageBand === l.level ? "border-accent bg-accent/10" : "border-line"}`}
                >
                  <span className="block font-semibold">{l.ages}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      {member && (
        <Card>
          <h2 className="font-semibold">Niveau par domaine</h2>
          <p className="mt-1 text-sm text-muted">
            Il s&apos;ajuste tout seul pendant les parties. Tu peux le régler à la main si tu sais que {member.nickname} est en avance ou en difficulté dans un domaine.
          </p>
          <ul className="mt-4 divide-y divide-line">
            {CATEGORIES.map((c) => (
              <li key={c} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span aria-hidden>{CATEGORY_INFO[c].emoji}</span> {CATEGORY_INFO[c].label}
                  <span className="block text-xs text-muted">{levelName(levels[c])}</span>
                </span>
                <Stepper
                  label={`le niveau en ${CATEGORY_INFO[c].label}`}
                  value={levels[c]}
                  min={1}
                  max={5}
                  onChange={(v) => setLevels({ ...levels, [c]: v })}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="flex items-center gap-3">
        <Avatar member={{ avatar }} />
        <Button className="flex-1" disabled={!valid} onClick={save}>
          {member ? "Enregistrer" : "Ajouter à la famille"}
        </Button>
      </div>
      <Button variant="ghost" className="w-full" onClick={onDone}>
        Annuler
      </Button>

      {member &&
        (confirmDelete ? (
          <Card className="border-bad">
            <p className="font-medium">Supprimer {member.nickname} et toutes ses données (points, niveaux) ?</p>
            <p className="mt-1 text-sm text-muted">Cette action est définitive.</p>
            <div className="mt-4 flex gap-2">
              <Button variant="danger" className="flex-1" onClick={remove}>
                Supprimer
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>
                Garder
              </Button>
            </div>
          </Card>
        ) : (
          <Button variant="ghost" className="w-full text-bad" onClick={() => setConfirmDelete(true)}>
            Supprimer ce profil
          </Button>
        ))}
    </div>
  );
}
