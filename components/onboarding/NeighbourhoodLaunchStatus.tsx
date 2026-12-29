"use client";
import Link from "next/link";
import { useText } from "@/app/language";
import { LAUNCH_STATUS, type OnboardingState } from "@/lib/onboarding";

export function NeighbourhoodLaunchStatus({
  state,
  onConsent,
  busy = false,
  error = "",
}: {
  state: OnboardingState;
  onConsent: (marketing: boolean) => void;
  busy?: boolean;
  error?: string;
}) {
  const t = useText();
  const mine = state.areas.length
    ? state.areas
    : state.primary
      ? [state.primary]
      : [];
  const rows = mine.map(
    (name) =>
      state.launch.find((l) => l.name === name) ?? {
        name,
        city: "",
        status: "coming_soon" as const,
      },
  );
  const anyLive = rows.some((r) => r.status === "live");
  return (
    <div className="ob-launch">
      {rows.length > 0 ? (
        <ul className="ob-launch-list">
          {rows.map((r) => (
            <li key={r.name} className={"ob-launch-row is-" + r.status}>
              <div className="ob-launch-top">
                <div>
                  <strong>{r.name}</strong>
                  {r.city && <span>{r.city}</span>}
                </div>
                <span className="ob-launch-status">
                  {t(
                    LAUNCH_STATUS[r.status].fr,
                    LAUNCH_STATUS[r.status].en,
                  )}
                </span>
              </div>
              <p className="ob-launch-desc">
                {r.status === "live"
                  ? t(
                      "Des restaurants participants vous accueillent déjà.",
                      "Participating restaurants are already welcoming members.",
                    )
                  : r.status === "recruiting"
                    ? t(
                        "Nous approchons des restaurants dans ce quartier. Aucun n'est encore participant.",
                        "We're reaching out to restaurants in this neighbourhood. None are participating yet.",
                      )
                    : t(
                        "Aucun restaurant participant dans ce quartier pour l'instant.",
                        "No participating restaurant in this neighbourhood yet.",
                      )}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ob-hint">
          {t(
            "Choisissez un quartier pour voir son statut de lancement.",
            "Choose a neighbourhood to see its launch status.",
          )}
        </p>
      )}
      {!anyLive && (
        <div className="ob-launch-consent">
          <p className="ob-launch-truth">
            {t(
              "Nous n'affichons ni date de lancement ni nombre de restaurants tant que ce n'est pas réel.",
              "We don't show launch dates or restaurant counts until they're real.",
            )}
          </p>
          {state.marketing ? (
            <>
              <p className="ob-success" role="status">
                {t(
                  "C'est noté : vous recevrez des nouvelles quand un restaurant rejoindra la boucle dans votre quartier.",
                  "You're set: we'll let you know when a restaurant joins the loop in your neighbourhood.",
                )}
              </p>
              <button
                type="button"
                className="ob-link"
                disabled={busy}
                onClick={() => onConsent(false)}
              >
                {t("Ne plus recevoir de nouvelles", "Stop receiving updates")}
              </button>
            </>
          ) : (
            <>
              <p className="ob-hint">
                {t(
                  "En activant ces nouvelles, vous acceptez de recevoir des courriels de Restolooop sur les ouvertures de restaurants. Vous pouvez retirer ce consentement en tout temps.",
                  "By turning on updates, you agree to receive Restolooop emails about restaurant openings. You can withdraw this consent at any time.",
                )}
              </p>
              <button
                type="button"
                className="ob-btn ob-btn-ghost"
                disabled={busy}
                onClick={() => onConsent(true)}
              >
                {t("M'informer quand ça ouvre", "Keep me posted")}
              </button>
            </>
          )}
          {error && (
            <p className="ob-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
      {anyLive && (
        <Link className="ob-link" href="/explore">
          {t(
            "Explorer les restaurants participants",
            "Explore participating restaurants",
          )}{" "}
          →
        </Link>
      )}
    </div>
  );
}
