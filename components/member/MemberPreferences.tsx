"use client";
import { useState, type FormEvent } from "react";
import { useText } from "@/app/language";
import { AreaTiles } from "@/components/onboarding/NeighbourhoodSelector";
import { CategoryTiles } from "@/components/onboarding/RestaurantCategorySelector";
import { DiningOccasionSelector } from "@/components/onboarding/DiningOccasionSelector";
import { DietaryPreferenceSelector } from "@/components/onboarding/DietaryPreferenceSelector";
import { BudgetPreferenceSelector } from "@/components/onboarding/BudgetPreferenceSelector";
import { rpcErrorMessage } from "@/components/onboarding/ui";
import {
  AREAS,
  type AreaOption,
  type OnboardingState,
} from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

export function MemberPreferences({
  state,
  setState,
}: {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState | null>>;
}) {
  const t = useText();
  const initialPrimary = state.primary || state.areas[0] || "";
  const [primary, setPrimary] = useState(initialPrimary);
  const [additional, setAdditional] = useState(
    state.areas.filter((a) => a !== initialPrimary),
  );
  const [tastes, setTastes] = useState(state.tastes);
  const [dining, setDining] = useState(state.dining);
  const [dietary, setDietary] = useState(state.dietary);
  const [budget, setBudget] = useState(state.budget ?? "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const areaOptions: AreaOption[] = [...AREAS];
  for (const item of state.launch)
    if (!areaOptions.some((a) => a.name === item.name))
      areaOptions.push({
        name: item.name,
        city: item.city === "Laval" ? "Laval" : "Montréal",
      });

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!primary) return;
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const result = await rpc<OnboardingState>(
        "onboarding",
        "",
        "preferences",
        "",
        {
          areas: [primary, ...additional.filter((a) => a !== primary)],
          tastes,
          dining,
          dietary,
          budget: budget || null,
        },
      );
      setState(result);
      setSaved(true);
    } catch (failure) {
      setError(rpcCode(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="mb-page">
      <header className="mb-head">
        <p className="mb-kicker">{t("Mes préférences", "My Preferences")}</p>
        <h1 className="ob-title">
          {t("Vos goûts, votre passeport.", "Your tastes, your passport.")}
        </h1>
        <p className="ob-lede">
          {t(
            "Mettez à jour vos quartiers, vos envies et vos préférences. Tout est facultatif sauf le quartier principal.",
            "Update your neighbourhoods, cravings and preferences. Everything is optional except the primary neighbourhood.",
          )}
        </p>
      </header>
      <form className="ob-form mb-preferences" onSubmit={save}>
        <section className="ob-fieldset" aria-labelledby="mb-pref-areas">
          <h2 id="mb-pref-areas" className="ob-subtitle">
            {t("Quartiers", "Neighbourhoods")}
          </h2>
          <AreaTiles
            primary={primary}
            additional={additional}
            areas={areaOptions}
            onChange={(nextPrimary, nextAdditional) => {
              setPrimary(nextPrimary);
              setAdditional(nextAdditional);
              setSaved(false);
            }}
            idPrefix="mb-area"
          />
        </section>
        <section className="ob-fieldset" aria-labelledby="mb-pref-tastes">
          <h2 id="mb-pref-tastes" className="ob-subtitle">
            {t("Ce qui vous tente", "What you're in the mood for")}
          </h2>
          <CategoryTiles
            value={tastes}
            onChange={(value) => {
              setTastes(value);
              setSaved(false);
            }}
            idPrefix="mb-cat"
          />
        </section>
        <DiningOccasionSelector
          value={dining}
          onChange={(value) => {
            setDining(value);
            setSaved(false);
          }}
        />
        <DietaryPreferenceSelector
          value={dietary}
          onChange={(value) => {
            setDietary(value);
            setSaved(false);
          }}
        />
        <BudgetPreferenceSelector
          value={budget}
          onChange={(value) => {
            setBudget(value);
            setSaved(false);
          }}
        />
        {error && (
          <p className="ob-error" role="alert">
            {rpcErrorMessage(error, t)}
          </p>
        )}
        {saved && (
          <p className="ob-success" role="status">
            {t("Préférences enregistrées.", "Preferences saved.")}
          </p>
        )}
        <div className="ob-actions">
          <button
            type="submit"
            className="ob-btn ob-btn-primary"
            disabled={busy || !primary}
          >
            {busy
              ? t("Enregistrement…", "Saving…")
              : t("Enregistrer mes préférences", "Save my preferences")}
          </button>
        </div>
      </form>
    </article>
  );
}
