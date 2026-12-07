"use client";
import { useI18n } from "@/i18n/I18nProvider";

export function Unavailable({ what }: { what: string }) {
  const { t } = useI18n();
  return (
    <div className="rounded-3xl border border-line bg-surface p-5 text-sm text-muted">
      {t("{what} : indisponible pour le moment. Les autres sections fonctionnent normalement.", { what: t(what) })}
    </div>
  );
}

export function LoadingLabel() {
  const { t } = useI18n();
  return <span className="sr-only">{t("Chargement")}</span>;
}
