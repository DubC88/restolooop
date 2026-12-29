"use client";
import { useText } from "@/app/language";
import type { OnboardingState } from "@/lib/onboarding";
import { PassportPreview } from "./PassportPreview";

export function PassportReveal({
  state,
  onExplore,
}: {
  state: OnboardingState;
  onExplore: () => void;
}) {
  const t = useText();
  return (
    <section className="ob-reveal">
      <header className="ob-step-head ob-center">
        <p className="ob-eyebrow">
          {t("Chapitre 4 · Révéler", "Chapter 4 · Reveal")}
        </p>
        <h1 className="ob-title">
          {t("Bienvenue dans la boucle.", "Welcome to the loop.")}
        </h1>
        <p className="ob-lede">
          {t(
            "Votre parcours gourmand commence ici.",
            "Your restaurant journey starts here.",
          )}
        </p>
      </header>
      <div className="ob-reveal-stage">
        <PassportPreview state={state} reveal />
      </div>
      <p className="ob-reveal-note">
        {t(
          "L'étampe de bienvenue est offerte à la création de votre passeport. Ce n'est pas une visite de restaurant : elle ne compte pas dans vos visites vérifiées et n'ouvre aucune récompense.",
          "The welcome stamp is given when your passport opens. It is not a restaurant visit: it doesn't count toward verified visits and doesn't unlock rewards.",
        )}
      </p>
      <div className="ob-actions ob-center-actions">
        <button
          type="button"
          className="ob-btn ob-btn-primary"
          onClick={onExplore}
        >
          {t("Explorer mon passeport", "Explore my passport")}{" "}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
