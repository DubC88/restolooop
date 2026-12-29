"use client";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { useLocale, useText } from "@/app/language";
import { rpcErrorMessage } from "@/components/onboarding/ui";
import { formatDay, type OnboardingState } from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

export function MemberProfile({
  state,
  setState,
}: {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState | null>>;
}) {
  const t = useText();
  const { en } = useLocale();
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "";
  const status = state.gold
    ? t("Membre fondateur", "Founding member")
    : t("Membre", "Member");

  async function toggleConsent(marketing: boolean) {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      setState(
        await rpc<OnboardingState>("onboarding", "", "consent", "", {
          marketing,
        }),
      );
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
        <p className="mb-kicker">{t("Profil", "Profile")}</p>
        <h1 className="ob-title">{t("Mon profil", "My profile")}</h1>
      </header>
      <dl className="mb-facts mb-profile-facts">
        <div>
          <dt>{t("Prénom", "First name")}</dt>
          <dd>{state.firstName?.trim() || "—"}</dd>
        </div>
        <div>
          <dt>{t("Courriel", "Email")}</dt>
          <dd>{email || "—"}</dd>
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
          <dt>{t("Membre depuis", "Member since")}</dt>
          <dd>{formatDay(state.issued, en) || "—"}</dd>
        </div>
      </dl>
      <p>
        <Link className="ob-btn ob-btn-ghost" href="/me/preferences">
          {t("Modifier mes préférences", "Edit my preferences")}
        </Link>
      </p>
      <section className="mb-consent" aria-labelledby="mb-consent-title">
        <h2 id="mb-consent-title" className="ob-subtitle">
          {t("Nouvelles et découvertes", "News and discoveries")}
        </h2>
        <label className="ob-check">
          <input
            type="checkbox"
            checked={state.marketing}
            disabled={busy}
            onChange={(e) => void toggleConsent(e.target.checked)}
          />
          <span>
            {t(
              "Je souhaite recevoir des nouvelles de Restolooop, des découvertes de restaurants et des mises à jour.",
              "Send me Restolooop news, restaurant discoveries and updates.",
            )}
          </span>
        </label>
        <p className="ob-hint">
          {t(
            "Ce consentement est distinct de votre compte. Vous pouvez le retirer en tout temps en décochant cette case.",
            "This consent is separate from your account. You can withdraw it anytime by unchecking this box.",
          )}
        </p>
        {saved && (
          <p className="ob-success" role="status">
            {t("Préférence enregistrée.", "Preference saved.")}
          </p>
        )}
        {error && (
          <p className="ob-error" role="alert">
            {rpcErrorMessage(error, t)}
          </p>
        )}
      </section>
      <p className="ob-legal">
        <Link href="/privacy">
          {t("Politique de confidentialité", "Privacy notice")}
        </Link>
      </p>
    </article>
  );
}
