// Date « éditoriale » de Worldly : fuseau de Paris pour la version française.
export const EDITION_TZ = "Europe/Paris";

export function editionDate(now: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: EDITION_TZ, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const label = new Intl.DateTimeFormat("fr-FR", { timeZone: EDITION_TZ, weekday: "long", day: "numeric", month: "long" }).format(now);
  // Numéro du jour, stable pour une date donnée : sert à faire tourner le contenu du jour.
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  return { year, month, day, label: label.charAt(0).toUpperCase() + label.slice(1), dayNumber };
}

export function formatDateFr(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

export function formatNumberFr(n: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits }).format(n);
}

/** 1 234 567 890 → « 1,23 milliard » */
export function formatBigFr(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${formatNumberFr(n / 1e12, 2)} billion${abs >= 2e12 ? "s" : ""}`;
  if (abs >= 1e9) return `${formatNumberFr(n / 1e9, 2)} milliard${abs >= 2e9 ? "s" : ""}`;
  if (abs >= 1e6) return `${formatNumberFr(n / 1e6, 1)} million${abs >= 2e6 ? "s" : ""}`;
  return formatNumberFr(n);
}
