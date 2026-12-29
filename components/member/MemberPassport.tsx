"use client";
import Link from "next/link";
import { useState } from "react";
import { useLocale, useText } from "@/app/language";
import { Stamp } from "@/app/stamp";
import {
  PassportCover,
  PassportPreview,
} from "@/components/onboarding/PassportPreview";
import { formatDay, type OnboardingState } from "@/lib/onboarding";

export function MemberPassport({ state }: { state: OnboardingState }) {
  const t = useText();
  const { en } = useLocale();
  const [cover, setCover] = useState(false);
  const status = state.gold
    ? t("Membre fondateur", "Founding member")
    : t("Membre", "Member");
  return (
    <article className="mb-page">
      <header className="mb-head">
        <p className="mb-kicker">{t("Passeport gourmand", "Gourmand passport")}</p>
        <h1 className="ob-title">{t("Mon passeport", "My passport")}</h1>
      </header>
      <div className="mb-passport-layout">
        <div className="mb-passport-main">
          {cover ? (
            <div className="mb-cover-view">
              <PassportCover gold={state.gold} />
              <p className="ob-fineprint">
                {t("Couverture de votre passeport", "Your passport cover")}
              </p>
            </div>
          ) : (
            <PassportPreview state={state} />
          )}
          <button
            type="button"
            className="ob-btn ob-btn-ghost"
            aria-pressed={cover}
            onClick={() => setCover((value) => !value)}
          >
            {cover
              ? t("Voir l'intérieur du passeport", "See the passport inside")
              : t("Voir la couverture", "See the cover")}
          </button>
        </div>
        <aside className="mb-details">
          <dl className="mb-facts">
            <div>
              <dt>{t("Titulaire", "Holder")}</dt>
              <dd>{state.firstName?.trim() || t("Membre", "Member")}</dd>
            </div>
            <div>
              <dt>{t("N° de membre", "Member no.")}</dt>
              <dd className="ob-serial">{state.memberNo || "—"}</dd>
            </div>
            <div>
              <dt>{t("Quartier principal", "Primary neighbourhood")}</dt>
              <dd>{state.primary || "—"}</dd>
            </div>
            <div>
              <dt>{t("Statut", "Status")}</dt>
              <dd>{status}</dd>
            </div>
            <div>
              <dt>{t("Délivré le", "Issued")}</dt>
              <dd>{formatDay(state.issued, en) || "—"}</dd>
            </div>
            <div>
              <dt>{t("Étampes de visite vérifiées", "Verified visit stamps")}</dt>
              <dd>{state.verified}</dd>
            </div>
          </dl>
          <p className="ob-note">
            {t(
              "L'étampe de bienvenue est offerte quand votre passeport est créé. Elle ne compte pas comme une visite et n'ouvre aucune récompense.",
              "The welcome stamp is given when your passport opens. It doesn't count as a visit and doesn't unlock any reward.",
            )}
          </p>
          {state.venues.length > 0 && (
            <Link href="/me/rewards" className="ob-link">
              {t("Mes récompenses et cartes resto", "My rewards and restaurant cards")}{" "}
              →
            </Link>
          )}
        </aside>
      </div>
      <section className="mb-visits" aria-labelledby="mb-visits-title">
        <h2 id="mb-visits-title" className="ob-subtitle">
          {t("Étampes vérifiées", "Verified stamps")}
        </h2>
        {state.visits.length === 0 ? (
          <p className="mb-empty-text">
            {t(
              "Aucune visite vérifiée pour l'instant. Une étampe est ajoutée uniquement lorsqu'un restaurant confirme votre visite.",
              "No verified visits yet. A stamp is only added when a restaurant confirms your visit.",
            )}
          </p>
        ) : (
          <ul className="mb-visits-list">
            {state.visits.map((visit) => (
              <li key={visit.id}>
                <Stamp name={visit.name} area={visit.area} date={visit.date} />
                <div>
                  <strong>{visit.name}</strong>
                  <span>{visit.area}</span>
                  <span>{formatDay(visit.date, en)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
