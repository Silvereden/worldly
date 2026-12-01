import Link from "next/link";
import type { ReactNode } from "react";

/** Mise en page commune des écrans éditoriaux (serveur). */
export function Page({ title, kicker, subtitle, back, children }: { title: ReactNode; kicker?: ReactNode; subtitle?: ReactNode; back?: { href: string; label: string }; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))]">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-ink">
          <span aria-hidden>←</span> {back.label}
        </Link>
      )}
      <header className="mb-6">
        {kicker && <p className="text-sm font-medium text-muted">{kicker}</p>}
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </header>
      {children}
    </main>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Box({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-surface p-5 ${className}`}>{children}</div>;
}

/** Mention de source, toujours visible (principe « la confiance se voit »). */
export function SourceNote({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-muted">{children}</p>;
}

export function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-2 hover:text-accent">
      {children}
    </a>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse space-y-3" aria-busy aria-label="Chargement">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-20 rounded-3xl bg-surface-2" />
      ))}
    </div>
  );
}

export function Unavailable({ what }: { what: string }) {
  return <Box className="text-sm text-muted">{what} : indisponible pour le moment. Les autres sections fonctionnent normalement.</Box>;
}
