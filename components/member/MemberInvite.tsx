"use client";
import { useState } from "react";
import { useText } from "@/app/language";
import { FoundingMemberCard } from "@/components/onboarding/FoundingMemberCard";
import { ReferralCard } from "@/components/onboarding/ReferralCard";
import { rpcErrorMessage } from "@/components/onboarding/ui";
import { loadReferral, saveReferral, type OnboardingState } from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

export function MemberInvite({
  state,
  setState,
  origin,
}: {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState | null>>;
  origin: string;
}) {
  const t = useText();
  const [invite, setInvite] = useState(() => loadReferral());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createInvite() {
    setBusy(true);
    setError("");
    try {
      const result = await rpc<OnboardingState>("onboarding", "", "invite");
      setState(result);
      const token = result.invite || "";
      if (token) {
        setInvite(token);
        saveReferral(token);
      }
      return token;
    } catch (failure) {
      setError(rpcCode(failure));
      return "";
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="mb-page">
      <header className="mb-head">
        <p className="mb-kicker">{t("Inviter des amis", "Invite Friends")}</p>
        <h1 className="ob-title">
          {t("Faites grandir la boucle.", "Grow the loop.")}
        </h1>
        <p className="ob-lede">
          {t(
            "Un lien à partager avec les personnes qui comptent autour de vous.",
            "One link to share with the people around you.",
          )}
        </p>
      </header>
      <ReferralCard
        referrals={state.referrals}
        origin={origin}
        invite={invite}
        onInvite={createInvite}
        busy={busy}
        error={error ? rpcErrorMessage(error, t) : ""}
      />
      <FoundingMemberCard gold={state.gold} />
    </article>
  );
}
