"use client";
import Image from "next/image";
import Link from "next/link";
import { useText } from "@/app/language";
import { PHOTO_KEYS, type OnboardingState } from "@/lib/onboarding";

export function MemberExplore({ state }: { state: OnboardingState }) {
  const t = useText();
  const venues = state.venues;
  return (
    <article className="mb-page">
      <header className="mb-head">
        <p className="mb-kicker">{t("Explorer", "Explore")}</p>
        <h1 className="ob-title">
          {t("Les restaurants dans la boucle", "Restaurants in the loop")}
        </h1>
      </header>
      {!venues.length ? (
        <div className="mb-empty">
          <h2 className="ob-subtitle">
            {t("Les restaurants rejoignent la boucle.", "Restaurants are joining the loop.")}
          </h2>
          <p>
            {t(
              "Nous travaillons à amener de bons restaurants locaux dans votre quartier.",
              "We're working on bringing great local restaurants to your neighbourhood.",
            )}
          </p>
          <Link className="ob-btn ob-btn-primary" href="/me/nominations">
            {t("Suggérer un restaurant", "Suggest a restaurant")}{" "}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <>
          <p className="ob-lede">
            {t(
              "Voici les restaurants participants. Ouvrez votre carte au comptoir pour faire valider une visite.",
              "These are the participating restaurants. Open your card at the counter to validate a visit.",
            )}
          </p>
          <ul className="mb-venues">
            {venues.map((venue) => (
              <li key={venue.id} className="mb-venue">
                {venue.photo && PHOTO_KEYS.includes(venue.photo) ? (
                  <Image
                    className="mb-venue-photo"
                    src={`/brand/${venue.photo}.jpg`}
                    width={400}
                    height={260}
                    alt=""
                  />
                ) : (
                  <span className="mb-venue-mark" aria-hidden="true">
                    RL
                  </span>
                )}
                <div className="mb-venue-body">
                  <h2 className="ob-subtitle">{venue.name}</h2>
                  <p>
                    {venue.area} · {venue.city}
                  </p>
                  {venue.code && (
                    <a className="ob-btn ob-btn-ghost" href={`/q/${venue.code}`}>
                      {t("Ouvrir ma carte", "Open my card")}{" "}
                      <span aria-hidden="true">→</span>
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
