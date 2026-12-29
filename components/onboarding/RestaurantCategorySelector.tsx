"use client";
import { useText } from "@/app/language";
import { TASTES, type TasteOption } from "@/lib/onboarding";
import { Tick } from "./ui";

export function CategoryTiles({
  value,
  onChange,
  tastes = TASTES,
  idPrefix = "ob-cat",
}: {
  value: string[];
  onChange: (value: string[]) => void;
  tastes?: TasteOption[];
  idPrefix?: string;
}) {
  const t = useText();
  function toggle(slug: string) {
    onChange(
      value.includes(slug) ? value.filter((x) => x !== slug) : [...value, slug],
    );
  }
  return (
    <div
      className="ob-tiles ob-cat-tiles"
      role="group"
      aria-label={t("Types de restaurants", "Restaurant types")}
      id={`${idPrefix}-group`}
    >
      {tastes.map((item) => {
        const active = value.includes(item.slug);
        return (
          <button
            key={item.slug}
            type="button"
            className={"ob-tile ob-cat-tile" + (active ? " is-selected" : "")}
            aria-pressed={active}
            onClick={() => toggle(item.slug)}
          >
            <span className="ob-tile-name">{t(item.fr, item.en)}</span>
            <span className="ob-tile-tick" aria-hidden="true">
              {active && <Tick />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function RestaurantCategorySelector({
  value,
  onChange,
  onBack,
  onContinue,
  onSkip,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  onBack: () => void;
  onContinue: () => void;
  onSkip: () => void;
}) {
  const t = useText();
  return (
    <section className="ob-step">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 1 · Découvrir", "Chapter 1 · Discover")}
        </p>
        <h1 className="ob-title">
          {t("Qu'est-ce qui vous tente?", "What are you in the mood for?")}
        </h1>
        <p className="ob-lede">
          {t(
            "Choisissez les types de restaurants que vous aimez découvrir. Plusieurs choix sont possibles.",
            "Select the types of restaurants you enjoy discovering. You can pick several.",
          )}
        </p>
      </header>
      <CategoryTiles value={value} onChange={onChange} />
      <p className="ob-hint">
        {t(
          "Aucun choix n'est obligatoire — vous pourrez modifier vos préférences en tout temps.",
          "Nothing here is required — you can change your preferences anytime.",
        )}
      </p>
      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
          {t("Retour", "Back")}
        </button>
        <div className="ob-actions-end">
          <button
            type="button"
            className="ob-btn ob-btn-text"
            onClick={onSkip}
          >
            {t("Passer", "Skip")}
          </button>
          <button
            type="button"
            className="ob-btn ob-btn-primary"
            onClick={onContinue}
          >
            {t("Continuer", "Continue")} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
