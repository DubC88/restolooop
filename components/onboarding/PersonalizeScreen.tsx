"use client";
import { useText } from "@/app/language";
import { BudgetPreferenceSelector } from "./BudgetPreferenceSelector";
import { DietaryPreferenceSelector } from "./DietaryPreferenceSelector";
import { DiningOccasionSelector } from "./DiningOccasionSelector";

export function PersonalizeScreen({
  dining,
  dietary,
  budget,
  onDining,
  onDietary,
  onBudget,
  onBack,
  onContinue,
}: {
  dining: string[];
  dietary: string[];
  budget: string;
  onDining: (value: string[]) => void;
  onDietary: (value: string[]) => void;
  onBudget: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useText();
  return (
    <section className="ob-step">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 2 · Personnaliser", "Chapter 2 · Personalize")}
        </p>
        <h1 className="ob-title">
          {t(
            "Faisons de votre passeport le vôtre.",
            "Let's make your passport yours.",
          )}
        </h1>
        <p className="ob-lede">
          {t(
            "Dites-nous ce qui fait une belle sortie restaurant pour vous.",
            "Tell us a little about what makes a great dining experience for you.",
          )}
        </p>
      </header>
      <div className="ob-personalize">
        <DiningOccasionSelector value={dining} onChange={onDining} />
        <DietaryPreferenceSelector value={dietary} onChange={onDietary} />
        <BudgetPreferenceSelector value={budget} onChange={onBudget} />
      </div>
      <p className="ob-hint">
        {t(
          "Tout est facultatif. Vous pourrez modifier ces préférences depuis votre passeport.",
          "Everything is optional. You can change these preferences from your passport later.",
        )}
      </p>
      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
          {t("Retour", "Back")}
        </button>
        <button
          type="button"
          className="ob-btn ob-btn-primary"
          onClick={onContinue}
        >
          {t("Continuer", "Continue")} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
