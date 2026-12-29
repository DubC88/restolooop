"use client";
import { useText } from "@/app/language";
import { PassportCover } from "./PassportPreview";
import { WelcomeStamp } from "./WelcomeStamp";

export function WelcomeScreen({ onStart }: { onStart: () => void }) {
  const t = useText();
  return (
    <section className="ob-welcome">
      <div className="ob-welcome-copy">
        <p className="ob-eyebrow">
          {t(
            "Passeport gourmand · Montréal & Laval",
            "Gourmand passport · Montréal & Laval",
          )}
        </p>
        <h1 className="ob-title">
          {t(
            "Votre prochain restaurant coup de cœur vous attend.",
            "Your next favourite restaurant is waiting.",
          )}
        </h1>
        <p className="ob-lede">
          {t(
            "Découvrez les restaurants de votre quartier, accumulez des étampes vérifiées et savourez une nouvelle façon d'explorer votre ville.",
            "Discover local restaurants, collect verified visits and enjoy a new way to explore your neighbourhood.",
          )}
        </p>
        <div className="ob-welcome-actions">
          <button
            type="button"
            className="ob-btn ob-btn-primary ob-btn-block-mobile"
            onClick={onStart}
          >
            {t("Créons votre passeport", "Let's create your passport")}{" "}
            <span aria-hidden="true">→</span>
          </button>
          <p className="ob-fineprint">
            {t(
              "Gratuit. Aucune carte de crédit requise.",
              "Free to join. No credit card required.",
            )}
          </p>
        </div>
      </div>
      <div className="ob-welcome-art" aria-hidden="true">
        <div className="ob-welcome-cover">
          <PassportCover />
        </div>
        <div className="ob-welcome-stamp">
          <WelcomeStamp size={124} />
        </div>
      </div>
    </section>
  );
}
