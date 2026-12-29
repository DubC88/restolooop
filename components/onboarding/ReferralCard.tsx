"use client";
import { useEffect, useState } from "react";
import { useText } from "@/app/language";

export function ReferralCard({
  referrals,
  origin,
  invite,
  onInvite,
  busy = false,
  error = "",
}: {
  referrals: number;
  origin: string;
  invite: string;
  onInvite: () => Promise<string>;
  busy?: boolean;
  error?: string;
}) {
  const t = useText();
  const [copied, setCopied] = useState<"" | "copied" | "failed">("");
  const base =
    origin || (typeof window !== "undefined" ? window.location.origin : "");
  const link = invite ? `${base}/onboarding?invite=${invite}` : "";
  const canShare =
    link !== "" &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function";

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(""), 3500);
    return () => clearTimeout(id);
  }, [copied]);

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
  }
  async function inviteFriend() {
    if (link) {
      await copy();
      return;
    }
    await onInvite();
  }
  async function share() {
    if (!link) return;
    try {
      await navigator.share({
        title: "Restolooop",
        text: t(
          "Je découvre mes restaurants avec Restolooop. Rejoins la boucle!",
          "I'm discovering restaurants with Restolooop. Join the loop!",
        ),
        url: link,
      });
    } catch {}
  }

  return (
    <section className="ob-referral" aria-labelledby="ob-referral-title">
      <p className="ob-eyebrow">{t("Parrainage", "Referrals")}</p>
      <h2 id="ob-referral-title" className="ob-subtitle">
        {t("Amenez un ami dans la boucle.", "Bring a friend into the loop.")}
      </h2>
      <p className="ob-body">
        {t(
          "Invitez des amis à découvrir des restaurants avec vous.",
          "Invite friends to discover restaurants with you.",
        )}
      </p>
      {link && (
        <div className="ob-referral-link">
          <label htmlFor="ob-referral-url">
            {t("Votre lien d'invitation", "Your invitation link")}
          </label>
          <input
            id="ob-referral-url"
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="ob-referral-actions">
            <button
              type="button"
              className="ob-btn ob-btn-ghost"
              onClick={() => void copy()}
            >
              {t("Copier le lien", "Copy link")}
            </button>
            {canShare && (
              <button
                type="button"
                className="ob-btn ob-btn-ghost"
                onClick={() => void share()}
              >
                {t("Partager", "Share")}
              </button>
            )}
          </div>
          {copied === "copied" && (
            <p className="ob-success" role="status">
              {t("Lien copié.", "Link copied.")}
            </p>
          )}
          {copied === "failed" && (
            <p className="ob-hint" role="status">
              {t(
                "La copie automatique est indisponible. Sélectionnez le lien ci-dessus pour le copier.",
                "Automatic copy isn't available. Select the link above to copy it.",
              )}
            </p>
          )}
        </div>
      )}
      {error && (
        <p className="ob-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="ob-btn ob-btn-primary"
        onClick={() => void inviteFriend()}
        disabled={busy}
      >
        {busy
          ? t("Un instant…", "One moment…")
          : link
            ? t("Copier mon lien d'invitation", "Copy my invitation link")
            : t("Inviter un ami", "Invite a friend")}
      </button>
      <p className="ob-referral-count">
        {t("Amis inscrits grâce à votre lien", "Friends who joined through your link")}
        : <strong>{referrals}</strong>
      </p>
      <p className="ob-hint">
        {t(
          "Un parrainage compte seulement quand un ami crée un compte vérifié avec votre lien. Un simple clic ne compte pas. Pendant la campagne de lancement, un filleul vérifié donne le statut Membre fondateur à vous deux.",
          "A referral only counts when a friend creates a verified account through your link. A click alone doesn't count. During the launch campaign, a verified referral grants Founding member status to both of you.",
        )}
      </p>
    </section>
  );
}
