"use client";
import { useText } from "@/app/language";
import type { OnboardingState } from "@/lib/onboarding";
import { FoundingMemberCard } from "./FoundingMemberCard";
import { NeighbourhoodLaunchStatus } from "./NeighbourhoodLaunchStatus";
import { ReferralCard } from "./ReferralCard";

export function FoundingStep({
  state,
  origin,
  invite,
  onInvite,
  onBack,
  onNext,
  onFinish,
  busy,
  error,
}: {
  state: OnboardingState;
  origin: string;
  invite: string;
  onInvite: () => Promise<string>;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  busy: boolean;
  error: string;
}) {
  const t = useText();
  return (
    <section className="ob-step">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 5 · Explorer", "Chapter 5 · Explore")}
        </p>
        <h1 className="ob-title">
          {t(
            "Aidez à façonner les premiers quartiers Restolooop.",
            "Help shape the first Restolooop neighbourhoods.",
          )}
        </h1>
        <p className="ob-lede">
          {t(
            "Faites partie de la première communauté qui amène les restaurants locaux dans la boucle.",
            "Be part of the early community helping bring local restaurants into the loop.",
          )}
        </p>
      </header>
      <FoundingMemberCard gold={state.gold} />
      <ReferralCard
        referrals={state.referrals}
        origin={origin}
        invite={invite}
        onInvite={onInvite}
        busy={busy}
        error={error}
      />
      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
          {t("Retour", "Back")}
        </button>
        <div className="ob-actions-end">
          <button
            type="button"
            className="ob-btn ob-btn-text"
            onClick={onFinish}
          >
            {t("Aller à mon passeport", "Go to my passport")}
          </button>
          <button type="button" className="ob-btn ob-btn-primary" onClick={onNext}>
            {t("Continuer", "Continue")} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export function LaunchStep({
  state,
  onConsent,
  onBack,
  onFinish,
  busy,
  error,
}: {
  state: OnboardingState;
  onConsent: (marketing: boolean) => void;
  onBack: () => void;
  onFinish: () => void;
  busy: boolean;
  error: string;
}) {
  const t = useText();
  return (
    <section className="ob-step">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 5 · Explorer", "Chapter 5 · Explore")}
        </p>
        <h1 className="ob-title">
          {t(
            "Votre quartier se prépare.",
            "Your neighbourhood is getting ready.",
          )}
        </h1>
        <p className="ob-lede">
          {t(
            "Nous approchons des restaurants locaux pour amener Restolooop dans votre secteur.",
            "We're connecting with local restaurants to bring Restolooop to your area.",
          )}
        </p>
      </header>
      <NeighbourhoodLaunchStatus
        state={state}
        onConsent={onConsent}
        busy={busy}
        error={error}
      />
      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
          {t("Retour", "Back")}
        </button>
        <button
          type="button"
          className="ob-btn ob-btn-primary"
          onClick={onFinish}
        >
          {t("Aller à mon passeport", "Go to my passport")}{" "}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
