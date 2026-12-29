"use client";
import Link from "next/link";
import { useText } from "@/app/language";
import { PassportPreview } from "@/components/onboarding/PassportPreview";
import type { OnboardingState } from "@/lib/onboarding";

export function MemberHome({ state }: { state: OnboardingState }) {
  const t = useText();
  const firstName = state.firstName?.trim();
  const greeting = firstName
    ? t(`Bonjour, ${firstName}.`, `Hello, ${firstName}.`)
    : t("Bonjour.", "Hello.");
  const status = state.gold
    ? t("Membre fondateur", "Founding member")
    : t("Membre", "Member");
  return (
    <article className="mb-home">
      <header className="mb-hero">
        <p className="mb-kicker">{t("Mon passeport gourmand", "My gourmand passport")}</p>
        <h1 className="ob-title">{greeting}</h1>
        <div className="mb-meta">
          {state.primary && (
            <span className="mb-meta-item">
              <span className="mb-meta-label">{t("Quartier", "Neighbourhood")}</span>
              {state.primary}
            </span>
          )}
          <span className={"mb-badge" + (state.gold ? " is-gold" : "")}>{status}</span>
          {state.memberNo && (
            <span className="mb-meta-item">
              <span className="mb-meta-label">{t("N° de membre", "Member no.")}</span>
              <span className="ob-serial">{state.memberNo}</span>
            </span>
          )}
        </div>
      </header>
      <section className="mb-panel" aria-labelledby="mb-home-passport">
        <h2 id="mb-home-passport" className="sr-only">
          {t("Mon passeport", "My passport")}
        </h2>
        <div className="mb-passport-wrap">
          <PassportPreview state={state} />
        </div>
        <div className="mb-side">
          <dl className="mb-stats">
            <div>
              <dt>{t("Étampe de bienvenue", "Welcome stamp")}</dt>
              <dd>1</dd>
              <p>
                {t(
                  "Offerte à la création — ne compte pas comme une visite",
                  "Given when your passport opens — not a restaurant visit",
                )}
              </p>
            </div>
            <div>
              <dt>{t("Visites vérifiées", "Verified visits")}</dt>
              <dd>{state.verified}</dd>
              <p>
                {t(
                  "Étampes confirmées en restaurant",
                  "Stamps confirmed at a restaurant",
                )}
              </p>
            </div>
          </dl>
          <Link className="ob-btn ob-btn-primary ob-btn-block" href="/me/passport">
            {t("Voir mon passeport", "View my passport")}{" "}
            <span aria-hidden="true">→</span>
          </Link>
          {state.venues.length === 0 ? (
            <div className="mb-note">
              <p className="mb-note-title">
                {t("Les restaurants rejoignent la boucle.", "Restaurants are joining the loop.")}
              </p>
              <p>
                {t(
                  "Nous travaillons à amener de bons restaurants locaux dans votre quartier.",
                  "We're working on bringing great local restaurants to your neighbourhood.",
                )}
              </p>
              <Link className="ob-link" href="/me/nominations">
                {t("Suggérer un restaurant", "Suggest a restaurant")} →
              </Link>
            </div>
          ) : (
            <Link className="ob-link" href="/explore">
              {t(
                "Découvrir les restaurants participants",
                "See participating restaurants",
              )}{" "}
              →
            </Link>
          )}
        </div>
      </section>
    </article>
  );
}
