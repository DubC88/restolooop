"use client";
import { useAuth } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AccountCreationForm } from "@/components/onboarding/AccountCreationForm";
import { FoundingStep, LaunchStep } from "@/components/onboarding/ExploreSteps";
import { NeighbourhoodSelector } from "@/components/onboarding/NeighbourhoodSelector";
import { OnboardingLayout } from "@/components/onboarding/OnboardingLayout";
import { PassportReveal } from "@/components/onboarding/PassportReveal";
import { PersonalizeScreen } from "@/components/onboarding/PersonalizeScreen";
import { RestaurantCategorySelector } from "@/components/onboarding/RestaurantCategorySelector";
import { RestaurantNominationForm } from "@/components/onboarding/RestaurantNominationForm";
import { rpcErrorMessage } from "@/components/onboarding/ui";
import { WelcomeScreen } from "@/components/onboarding/WelcomeScreen";
import { useText } from "./language";
import {
  AREAS,
  chapterFor,
  clearDraft,
  draftPayload,
  loadDraft,
  loadReferral,
  saveDraft,
  saveReferral,
  sanitizeDraft,
  type Draft,
  type OnboardingState,
} from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

const INVITE = /^[a-f0-9-]{36}$/;

export default function Onboarding({ origin }: { origin: string }) {
  const t = useText();
  const router = useRouter();
  const inviteParam = useSearchParams().get("invite") ?? "";
  const { isLoaded, isSignedIn } = useAuth();
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => sanitizeDraft({}));
  const [state, setState] = useState<OnboardingState | null>(null);
  const [inviteToken, setInviteToken] = useState("");
  const [finalizing, setFinalizing] = useState(false);
  const [completeError, setCompleteError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const draftRef = useRef(draft);
  const persist = useRef(true);
  const completing = useRef(false);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    const loaded = loadDraft();
    if (INVITE.test(inviteParam)) loaded.invite = inviteParam;
    const next = sanitizeDraft(loaded);
    const referral = loadReferral();
    queueMicrotask(() => {
      setDraft(next);
      setInviteToken(referral);
      setReady(true);
    });
  }, [inviteParam]);

  useEffect(() => {
    if (!ready || !persist.current) return;
    saveDraft(draft);
  }, [draft, ready]);

  useEffect(() => {
    if (!ready || !isLoaded || !isSignedIn || completing.current) return;
    let active = true;
    rpc<OnboardingState>("onboarding", "", "state")
      .then((s) => {
        if (!active || completing.current) return;
        setState(s);
        if (s.member && s.completed) {
          router.replace("/me");
          return;
        }
        if (s.member)
          setDraft((prev) => {
            const primary = prev.primary || s.primary || s.areas[0] || "";
            return sanitizeDraft({
              ...prev,
              firstName: prev.firstName || s.firstName || "",
              primary,
              areas: prev.areas.length
                ? prev.areas
                : s.areas.filter((a) => a !== primary),
              tastes: prev.tastes.length ? prev.tastes : s.tastes,
              dining: prev.dining.length ? prev.dining : s.dining,
              dietary: prev.dietary.length ? prev.dietary : s.dietary,
              budget: prev.budget || s.budget || "",
              nominations: prev.nominations.some((n) => n.name.trim())
                ? prev.nominations
                : s.nominations.map((n) => ({
                    name: n.name,
                    area: n.area ?? "",
                    comment: n.comment ?? "",
                  })),
              step: Math.max(prev.step, 6),
            });
          });
      })
      .catch((error) => {
        if (active && rpcCode(error) === "login")
          router.replace(
            "/sign-in?next=" + encodeURIComponent("/onboarding"),
          );
      });
    return () => {
      active = false;
    };
  }, [ready, isLoaded, isSignedIn, router]);

  const update = useCallback((patch: Partial<Draft>) => {
    setDraft((prev) => sanitizeDraft({ ...prev, ...patch }));
  }, []);
  const go = useCallback(
    (step: number) => update({ step: Math.min(9, Math.max(1, step)) }),
    [update],
  );

  const finalize = useCallback(async (): Promise<boolean> => {
    completing.current = true;
    setFinalizing(true);
    setCompleteError("");
    const payload = draftPayload(draftRef.current);
    const send = () =>
      rpc<OnboardingState>("onboarding", "", "complete", "", payload);
    try {
      let result: OnboardingState;
      try {
        result = await send();
      } catch (error) {
        if (rpcCode(error) !== "login") throw error;
        await new Promise((resolve) => setTimeout(resolve, 900));
        result = await send();
      }
      persist.current = false;
      clearDraft();
      setState(result);
      setDraft((prev) => ({ ...prev, step: 7 }));
    } catch (error) {
      completing.current = false;
      setCompleteError(rpcCode(error));
      return false;
    } finally {
      setFinalizing(false);
    }
    return true;
  }, []);

  const createInvite = useCallback(async (): Promise<string> => {
    setActionBusy(true);
    setActionError("");
    try {
      const result = await rpc<OnboardingState>("onboarding", "", "invite");
      setState(result);
      const token = result.invite || "";
      if (token) {
        setInviteToken(token);
        saveReferral(token);
      }
      return token;
    } catch (error) {
      setActionError(rpcCode(error));
      return "";
    } finally {
      setActionBusy(false);
    }
  }, []);

  const setConsent = useCallback(async (marketing: boolean) => {
    setActionBusy(true);
    setActionError("");
    try {
      setState(
        await rpc<OnboardingState>("onboarding", "", "consent", "", {
          marketing,
        }),
      );
    } catch (error) {
      setActionError(rpcCode(error));
    } finally {
      setActionBusy(false);
    }
  }, []);

  const finish = useCallback(() => router.push("/me"), [router]);

  if (!ready)
    return (
      <OnboardingLayout chapter={0} step={0}>
        <p role="status" className="ob-loading">
          {t("Préparation de votre passeport…", "Preparing your passport…")}
        </p>
      </OnboardingLayout>
    );

  const requested = draft.step;
  const step = requested >= 7 && !state?.member ? 6 : requested;
  const chapter = chapterFor(step);
  const actionMessage = actionError ? rpcErrorMessage(actionError, t) : "";
  let screen: ReactNode = null;

  if (step === 1) {
    screen = <WelcomeScreen onStart={() => go(2)} />;
  } else if (step === 2) {
    screen = (
      <NeighbourhoodSelector
        primary={draft.primary}
        additional={draft.areas}
        areas={AREAS}
        onChange={(primary, areas) => update({ primary, areas })}
        onBack={() => go(1)}
        onContinue={() => go(3)}
      />
    );
  } else if (step === 3) {
    screen = (
      <RestaurantCategorySelector
        value={draft.tastes}
        onChange={(tastes) => update({ tastes })}
        onBack={() => go(2)}
        onContinue={() => go(4)}
        onSkip={() => update({ tastes: [], step: 4 })}
      />
    );
  } else if (step === 4) {
    screen = (
      <PersonalizeScreen
        dining={draft.dining}
        dietary={draft.dietary}
        budget={draft.budget}
        onDining={(dining) => update({ dining })}
        onDietary={(dietary) => update({ dietary })}
        onBudget={(budget) => update({ budget })}
        onBack={() => go(3)}
        onContinue={() => go(5)}
      />
    );
  } else if (step === 5) {
    screen = (
      <section className="ob-step">
        <header className="ob-step-head">
          <p className="ob-eyebrow">
            {t("Chapitre 2 · Personnaliser", "Chapter 2 · Personalize")}
          </p>
          <h1 className="ob-title">
            {t(
              "Quels restaurants devraient rejoindre la boucle?",
              "Which restaurants should join the loop?",
            )}
          </h1>
          <p className="ob-lede">
            {t(
              "Vous connaissez un restaurant local qui mérite plus d'attention? Dites-le-nous.",
              "Know a local restaurant that deserves more attention? Let us know.",
            )}
          </p>
        </header>
        <RestaurantNominationForm
          value={
            draft.nominations.length
              ? draft.nominations
              : [{ name: "", area: "", comment: "" }]
          }
          onChange={(nominations) => update({ nominations })}
          onSubmit={(nominations) => update({ nominations, step: 6 })}
          onBack={() => go(4)}
          onSkip={() => update({ nominations: [], step: 6 })}
        />
      </section>
    );
  } else if (step === 6) {
    screen = (
      <AccountCreationForm
        firstName={draft.firstName}
        onFirstName={(firstName) => update({ firstName })}
        marketing={draft.marketing}
        onMarketing={(marketing) => update({ marketing })}
        finalize={finalize}
        finalizing={finalizing}
        finalizeError={completeError}
        onBack={() => go(5)}
      />
    );
  } else if (step === 7 && state?.member) {
    screen = <PassportReveal state={state} onExplore={() => go(8)} />;
  } else if (step === 8 && state?.member) {
    screen = (
      <FoundingStep
        state={state}
        origin={origin}
        invite={inviteToken}
        onInvite={createInvite}
        onBack={() => go(7)}
        onNext={() => go(9)}
        onFinish={finish}
        busy={actionBusy}
        error={actionMessage}
      />
    );
  } else if (state?.member) {
    screen = (
      <LaunchStep
        state={state}
        onConsent={(marketing) => void setConsent(marketing)}
        onBack={() => go(8)}
        onFinish={finish}
        busy={actionBusy}
        error={actionMessage}
      />
    );
  }

  return (
    <OnboardingLayout chapter={chapter} step={step} wide={step === 1 || step === 7}>
      {screen}
    </OnboardingLayout>
  );
}
