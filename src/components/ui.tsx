"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CATEGORIES, CATEGORY_INFO, type Category, type Member } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-accent text-accent-ink hover:brightness-105",
    secondary: "bg-surface text-ink border border-line hover:bg-surface-2",
    ghost: "text-ink hover:bg-surface-2",
    danger: "bg-bad-bg text-bad hover:brightness-95",
  };
  return (
    <button
      {...props}
      className={`min-h-12 rounded-2xl px-5 font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-surface p-5 ${className}`}>{children}</div>;
}

export function Screen({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-32 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function Avatar({ member, size = 48 }: { member: Pick<Member, "avatar">; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-surface-2"
      style={{ width: size, height: size, fontSize: size * 0.55 }}
      aria-hidden
    >
      {member.avatar}
    </span>
  );
}

export function CategoryChip({ category, selected, onClick }: { category: Category; selected: boolean; onClick: () => void }) {
  const info = CATEGORY_INFO[category];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="flex min-h-12 items-center gap-2 rounded-2xl border px-4 font-medium transition"
      style={{
        borderColor: selected ? info.color : "var(--line)",
        background: selected ? `color-mix(in srgb, ${info.color} 14%, var(--surface))` : "var(--surface)",
      }}
    >
      <span aria-hidden>{info.emoji}</span>
      {info.label}
    </button>
  );
}

/** Radar des points forts : une branche par domaine, de 1 (centre) à 5 (bord). */
export function SkillRadar({ member, size = 150 }: { member: Member; size?: number }) {
  const c = size / 2;
  const r = size / 2 - 22;
  const n = CATEGORIES.length;
  const point = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(a) * r * v, c + Math.sin(a) * r * v] as const;
  };
  const ring = (v: number) => CATEGORIES.map((_, i) => point(i, v).join(",")).join(" ");
  const shape = CATEGORIES.map((cat, i) => point(i, member.skills[cat].level / 5).join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Points forts par domaine">
      {[0.2, 0.4, 0.6, 0.8, 1].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="var(--line)" strokeWidth={1} />
      ))}
      <polygon points={shape} fill="color-mix(in srgb, var(--accent) 25%, transparent)" stroke="var(--accent)" strokeWidth={2} />
      {CATEGORIES.map((cat, i) => {
        const [x, y] = point(i, 1.22);
        return (
          <text key={cat} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={14}>
            {CATEGORY_INFO[cat].emoji}
          </text>
        );
      })}
    </svg>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className="size-9 rounded-xl border border-line text-lg disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Baisser ${label}`}>
        −
      </button>
      <span className="w-6 text-center font-semibold tabular-nums">{value}</span>
      <button type="button" className="size-9 rounded-xl border border-line text-lg disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Monter ${label}`}>
        +
      </button>
    </div>
  );
}
