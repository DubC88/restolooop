"use client";
import { useState } from "react";
import { useText } from "@/app/language";
import { RestaurantNominationForm } from "@/components/onboarding/RestaurantNominationForm";
import { rpcErrorMessage } from "@/components/onboarding/ui";
import {
  NOMINATION_STATUS,
  type NominationDraft,
  type OnboardingState,
} from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

const BLANK: NominationDraft = { name: "", area: "", comment: "" };

export function MemberNominations({
  state,
  setState,
}: {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState | null>>;
}) {
  const t = useText();
  const [rows, setRows] = useState<NominationDraft[]>(() =>
    state.nominations.length
      ? state.nominations.map((n) => ({
          name: n.name,
          area: n.area ?? "",
          comment: n.comment ?? "",
        }))
      : [{ ...BLANK }],
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function submit(list: NominationDraft[]) {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const result = await rpc<OnboardingState>(
        "onboarding",
        "",
        "nominations",
        "",
        { nominations: list },
      );
      setState(result);
      setRows(
        result.nominations.length
          ? result.nominations.map((n) => ({
              name: n.name,
              area: n.area ?? "",
              comment: n.comment ?? "",
            }))
          : [{ ...BLANK }],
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
        <p className="mb-kicker">{t("Mes suggestions", "My Nominations")}</p>
        <h1 className="ob-title">
          {t(
            "Quels restaurants devraient rejoindre la boucle?",
            "Which restaurants should join the loop?",
          )}
        </h1>
        <p className="ob-lede">
          {t(
            "Vos suggestions aident l'équipe à prioriser ses approches. Elles ne créent ni partenariat ni compte restaurant.",
            "Your suggestions help the team prioritize outreach. They don't create a partnership or a restaurant account.",
          )}
        </p>
      </header>
      {state.nominations.length > 0 && (
        <section className="mb-saved-nominations" aria-labelledby="mb-saved-title">
          <h2 id="mb-saved-title" className="ob-subtitle">
            {t("Vos suggestions", "Your suggestions")}
          </h2>
          <ul className="mb-nom-list">
            {state.nominations.map((n) => {
              const label = NOMINATION_STATUS[n.status] ?? {
                fr: n.status,
                en: n.status,
              };
              return (
                <li key={n.id}>
                  <div>
                    <strong>{n.name}</strong>
                    {(n.area || n.comment) && (
                      <span>
                        {[n.area, n.comment].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </div>
                  <span className="mb-status-chip">{t(label.fr, label.en)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <RestaurantNominationForm
        value={rows}
        onChange={(value) => {
          setRows(value);
          setSaved(false);
        }}
        onSubmit={submit}
        submitLabel={t("Enregistrer mes suggestions", "Save my nominations")}
        busy={busy}
        error={error ? rpcErrorMessage(error, t) : ""}
        status={saved ? t("Suggestions enregistrées.", "Nominations saved.") : ""}
      />
    </article>
  );
}
