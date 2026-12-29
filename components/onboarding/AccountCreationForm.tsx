"use client";
import { useAuth, useSignUp, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useText } from "@/app/language";
import { rpcErrorMessage } from "./ui";

type FieldErrors = {
  firstName?: string;
  email?: string;
  password?: string;
  code?: string;
  form?: string;
  exists?: boolean;
};
type ClerkErrorShape = {
  errors?: {
    code?: string;
    message?: string;
    longMessage?: string;
    paramName?: string;
    clerkRuntimeError?: boolean;
    meta?: { paramName?: string };
  }[];
  code?: string;
  message?: string;
  longMessage?: string;
  paramName?: string;
  clerkRuntimeError?: boolean;
  meta?: { paramName?: string };
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AccountCreationForm({
  firstName,
  onFirstName,
  marketing,
  onMarketing,
  finalize,
  finalizing,
  finalizeError,
  onBack,
}: {
  firstName: string;
  onFirstName: (value: string) => void;
  marketing: boolean;
  onMarketing: (value: boolean) => void;
  finalize: () => Promise<boolean>;
  finalizing: boolean;
  finalizeError: string;
  onBack: () => void;
}) {
  const t = useText();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signUp } = useSignUp();
  const [stage, setStage] = useState<"form" | "verify">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const authBusy = useRef(false);

  useEffect(() => {
    if (!cooldown) return;
    const id = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  function describe(error: unknown): FieldErrors {
    const e = (error ?? {}) as ClerkErrorShape;
    const first = e.errors?.[0] ?? e;
    const errorCode = first?.code ?? "";
    const message =
      first?.longMessage || first?.message || e.longMessage || e.message || "";
    const param = first?.paramName || first?.meta?.paramName || e.meta?.paramName;
    if (
      errorCode === "protect_check_execution_failed" ||
      first?.clerkRuntimeError ||
      e.clerkRuntimeError ||
      (!errorCode && message.startsWith("Clerk:"))
    )
      return {
        form: t(
          "La vérification de sécurité n'a pas abouti. Réessayez dans un instant.",
          "The security check didn't complete. Please try again in a moment.",
        ),
      };
    if (
      errorCode === "form_identifier_exists" ||
      errorCode === "identifier_exists"
    )
      return {
        email: t(
          "Un compte existe déjà avec ce courriel. Connectez-vous plutôt.",
          "An account already exists for this email. Sign in instead.",
        ),
        exists: true,
      };
    if (
      errorCode === "form_code_incorrect" ||
      errorCode === "verification_failed" ||
      errorCode === "expired_verification_code" ||
      errorCode === "verification_expired"
    )
      return {
        code: t(
          "Code invalide ou expiré. Vérifiez-le ou demandez un nouveau code.",
          "That code is invalid or expired. Check it or request a new code.",
        ),
      };
    if (errorCode.includes("password"))
      return {
        password:
          message || t("Ce mot de passe n'est pas accepté.", "That password isn't accepted."),
      };
    if (
      errorCode.includes("identifier") ||
      errorCode.includes("email") ||
      param === "email_address"
    )
      return {
        email:
          message ||
          t(
            "Cette adresse courriel n'est pas acceptée.",
            "That email address isn't accepted.",
          ),
      };
    if (errorCode.includes("first_name"))
      return {
        firstName: message || t("Entrez un prénom valide.", "Enter a valid first name."),
      };
    return {
      form:
        message ||
        t(
          "La création du compte a échoué. Vérifiez vos informations et réessayez.",
          "We couldn't create your account. Check your details and try again.",
        ),
    };
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const name = firstName.trim();
    const address = email.trim();
    const next: FieldErrors = {};
    if (!name)
      next.firstName = t("Entrez votre prénom.", "Enter your first name.");
    else if (name.length > 60)
      next.firstName = t("Le prénom est trop long.", "That first name is too long.");
    if (!EMAIL.test(address))
      next.email = t(
        "Entrez une adresse courriel valide (ex. nom@exemple.ca).",
        "Enter a valid email address (e.g. name@example.ca).",
      );
    if (password.length < 8)
      next.password = t(
        "Utilisez au moins 8 caractères.",
        "Use at least 8 characters.",
      );
    setErrors(next);
    if (next.firstName) return nameRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();
    if (authBusy.current) return;
    if (!isSignedIn && !signUp) return;
    authBusy.current = true;
    setSending(true);
    setNotice("");
    try {
      console.log("[v0] signUp.create start", Boolean(signUp));
      const created = await signUp!.create({
        firstName: name,
        emailAddress: address,
        password,
      });
      console.log(
        "[v0] signUp.create result",
        JSON.stringify(created?.error ?? null),
        signUp!.status,
        signUp!.unverifiedFields,
      );
      if (created.error) {
        setErrors(describe(created.error));
        return;
      }
      if (signUp!.status === "complete" && signUp!.createdSessionId) {
        const done = await signUp!.finalize();
        if (done.error) {
          setErrors(describe(done.error));
          return;
        }
        await finalize();
        return;
      }
      if (signUp!.unverifiedFields?.includes("email_address")) {
        const sent = await signUp!.verifications.sendEmailCode();
        if (sent.error) {
          setErrors(describe(sent.error));
          return;
        }
        setStage("verify");
        setNotice(
          t(
            `Nous avons envoyé un code de vérification à ${address}.`,
            `We sent a verification code to ${address}.`,
          ),
        );
        requestAnimationFrame(() => codeRef.current?.focus());
        return;
      }
      setErrors({
        form: t(
          "Une étape supplémentaire est requise. Rechargez la page pour réessayer.",
          "An extra step is required. Reload the page to try again.",
        ),
      });
    } catch (error) {
      console.log("[v0] signUp.create threw", error);
      setErrors(describe(error));
    } finally {
      authBusy.current = false;
      setSending(false);
    }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    const clean = code.replace(/\s+/g, "");
    if (!/^\d{4,8}$/.test(clean)) {
      setErrors({
        code: t(
          "Entrez le code à chiffres reçu par courriel.",
          "Enter the numeric code from your email.",
        ),
      });
      codeRef.current?.focus();
      return;
    }
    if (!signUp || authBusy.current) return;
    authBusy.current = true;
    setVerifying(true);
    setErrors({});
    try {
      const verified = await signUp.verifications.verifyEmailCode({
        code: clean,
      });
      if (verified.error) {
        setErrors(describe(verified.error));
        return;
      }
      if (signUp.status === "complete" && signUp.createdSessionId) {
        const done = await signUp.finalize();
        if (done.error) {
          setErrors(describe(done.error));
          return;
        }
        await finalize();
      } else {
        setErrors({
          code: t(
            "Le code n'a pas été accepté. Vérifiez-le ou demandez un nouveau code.",
            "That code wasn't accepted. Check it or request a new code.",
          ),
        });
      }
    } catch (error) {
      setErrors(describe(error));
    } finally {
      authBusy.current = false;
      setVerifying(false);
    }
  }

  function openPassport() {
    if (finalizing) return;
    if (!firstName.trim()) {
      setErrors({
        firstName: t("Entrez votre prénom.", "Enter your first name."),
      });
      nameRef.current?.focus();
      return;
    }
    setErrors({});
    void finalize();
  }

  async function resend() {
    if (!signUp || cooldown > 0) return;
    setResending(true);
    setErrors((current) => ({ ...current, code: undefined, form: undefined }));
    try {
      const sent = await signUp.verifications.sendEmailCode();
      if (sent.error) {
        setErrors(describe(sent.error));
        return;
      }
      setCooldown(30);
      setNotice(t("Nouveau code envoyé.", "A new code is on its way."));
    } catch (error) {
      setErrors(describe(error));
    } finally {
      setResending(false);
    }
  }

  const busy = sending || verifying || finalizing;
  const finalizeMessage = finalizeError
    ? rpcErrorMessage(finalizeError, t)
    : "";

  return (
    <section className="ob-step ob-account">
      <header className="ob-step-head">
        <p className="ob-eyebrow">
          {t("Chapitre 3 · Rejoindre", "Chapter 3 · Join")}
        </p>
        <h1 className="ob-title">
          {t("Votre passeport est presque prêt.", "Your passport is almost ready.")}
        </h1>
        <p className="ob-lede">
          {t(
            "Créez votre compte gratuit pour enregistrer vos préférences et accéder à votre passeport Restolooop.",
            "Create your free account to save your preferences and access your Restolooop passport.",
          )}
        </p>
      </header>

      {isLoaded && isSignedIn ? (
        <div className="ob-form">
          <p className="ob-success" role="status">
            {t("Vous êtes connecté.", "You are signed in.")}
          </p>
          {user?.primaryEmailAddress?.emailAddress && (
            <p className="ob-account-mail">
              {user.primaryEmailAddress.emailAddress}
            </p>
          )}
          <div className="ob-field">
            <label htmlFor="ob-account-first">
              {t("Prénom", "First name")}
            </label>
            <input
              ref={nameRef}
              id="ob-account-first"
              name="firstName"
              autoComplete="given-name"
              maxLength={60}
              value={firstName}
              onChange={(e) => {
                onFirstName(e.target.value);
                if (errors.firstName)
                  setErrors((x) => ({ ...x, firstName: undefined }));
              }}
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={
                errors.firstName ? "ob-account-first-err" : undefined
              }
              required
            />
            {errors.firstName && (
              <p id="ob-account-first-err" className="ob-error" role="alert">
                {errors.firstName}
              </p>
            )}
          </div>
          {finalizeMessage && (
            <p className="ob-alert" role="alert">
              {finalizeMessage}
            </p>
          )}
          <button
            type="button"
            className="ob-btn ob-btn-primary ob-btn-block"
            disabled={finalizing}
            onClick={openPassport}
          >
            {finalizing
              ? t("Création de votre passeport…", "Creating your passport…")
              : t("Créer mon passeport", "Create my passport")}{" "}
            <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="ob-link" onClick={onBack}>
            {t("Retour à mes préférences", "Back to my preferences")}
          </button>
        </div>
      ) : stage === "verify" ? (
        <form className="ob-form" noValidate onSubmit={verify}>
          <h2 className="ob-subtitle">
            {t("Vérifiez votre courriel", "Verify your email")}
          </h2>
          <p>
            {t("Entrez le code envoyé à", "Enter the code sent to")}{" "}
            <strong>{email.trim()}</strong>.
          </p>
          <div className="ob-field">
            <label htmlFor="ob-code">
              {t("Code de vérification", "Verification code")}
            </label>
            <input
              ref={codeRef}
              id="ob-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={8}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (errors.code) setErrors((x) => ({ ...x, code: undefined }));
              }}
              aria-invalid={Boolean(errors.code)}
              aria-describedby={errors.code ? "ob-code-err" : undefined}
            />
            {errors.code && (
              <p id="ob-code-err" className="ob-error" role="alert">
                {errors.code}
              </p>
            )}
          </div>
          {notice && (
            <p className="ob-success" role="status">
              {notice}
            </p>
          )}
          {finalizeMessage && (
            <p className="ob-alert" role="alert">
              {finalizeMessage}
            </p>
          )}
          <button
            type="submit"
            className="ob-btn ob-btn-primary ob-btn-block"
            disabled={busy}
          >
            {verifying || finalizing
              ? t("Vérification…", "Verifying…")
              : t("Vérifier et ouvrir mon passeport", "Verify and open my passport")}
          </button>
          <div className="ob-inline-actions">
            <button
              type="button"
              className="ob-link"
              disabled={resending || cooldown > 0}
              onClick={() => void resend()}
            >
              {cooldown > 0
                ? `${t("Renvoyer le code", "Resend code")} (${cooldown} s)`
                : resending
                  ? t("Envoi…", "Sending…")
                  : t("Renvoyer le code", "Resend code")}
            </button>
            <button
              type="button"
              className="ob-link"
              onClick={() => window.location.reload()}
            >
              {t("Recommencer l'inscription", "Start sign-up over")}
            </button>
          </div>
        </form>
      ) : (
        <form className="ob-form" noValidate onSubmit={submit}>
          <div className="ob-field">
            <label htmlFor="ob-first">{t("Prénom", "First name")}</label>
            <input
              ref={nameRef}
              id="ob-first"
              name="firstName"
              autoComplete="given-name"
              maxLength={60}
              value={firstName}
              onChange={(e) => {
                onFirstName(e.target.value);
                if (errors.firstName)
                  setErrors((x) => ({ ...x, firstName: undefined }));
              }}
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={errors.firstName ? "ob-first-err" : undefined}
              required
            />
            {errors.firstName && (
              <p id="ob-first-err" className="ob-error" role="alert">
                {errors.firstName}
              </p>
            )}
          </div>
          <div className="ob-field">
            <label htmlFor="ob-email">{t("Adresse courriel", "Email address")}</label>
            <input
              ref={emailRef}
              id="ob-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "ob-email-err" : undefined}
              required
            />
            {errors.email && (
              <p id="ob-email-err" className="ob-error" role="alert">
                {errors.email}
              </p>
            )}
          </div>
          <div className="ob-field">
            <label htmlFor="ob-password">{t("Mot de passe", "Password")}</label>
            <div className="ob-password">
              <input
                ref={passwordRef}
                id="ob-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors((x) => ({ ...x, password: undefined }));
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "ob-password-err ob-password-hint" : "ob-password-hint"
                }
                required
              />
              <button
                type="button"
                className="ob-link ob-password-toggle"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword
                  ? t("Masquer", "Hide")
                  : t("Afficher", "Show")}
              </button>
            </div>
            <p id="ob-password-hint" className="ob-hint">
              {t(
                "Au moins 8 caractères. Un mélange de lettres, de chiffres et de symboles est recommandé.",
                "At least 8 characters. A mix of letters, numbers and symbols is recommended.",
              )}
            </p>
            {errors.password && (
              <p id="ob-password-err" className="ob-error" role="alert">
                {errors.password}
              </p>
            )}
          </div>
          <label className="ob-check">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => onMarketing(e.target.checked)}
            />
            <span>
              {t(
                "Oui, je souhaite recevoir des nouvelles de Restolooop, des découvertes de restaurants et des mises à jour.",
                "Yes, send me Restolooop news, restaurant discoveries and updates.",
              )}{" "}
              <span className="ob-optional">
                {t("facultatif", "optional")}
              </span>
            </span>
          </label>
          <p className="ob-legal">
            {t(
              "En créant un compte, vous acceptez que Restolooop enregistre vos préférences. Consultez notre",
              "By creating an account, you agree that Restolooop stores your preferences. Read our",
            )}{" "}
            <Link href="/privacy">
              {t("politique de confidentialité", "privacy notice")}
            </Link>
            .
          </p>
          {errors.form && (
            <div className="ob-alert" role="alert">
              {errors.form}
              {errors.exists && (
                <>
                  {" "}
                  <Link href="/sign-in?next=%2Fonboarding">
                    {t("Se connecter", "Sign in")}
                  </Link>
                </>
              )}
            </div>
          )}
          {finalizeMessage && (
            <p className="ob-alert" role="alert">
              {finalizeMessage}
            </p>
          )}
          <button
            type="submit"
            className="ob-btn ob-btn-primary ob-btn-block"
            disabled={busy}
          >
            {sending
              ? t("Création du compte…", "Creating account…")
              : t("Créer mon passeport gratuit", "Create my free passport")}{" "}
            {!sending && <span aria-hidden="true">→</span>}
          </button>
          <p className="ob-fineprint">
            {t(
              "Gratuit pour toujours pour les clients. Aucune carte de crédit requise.",
              "Free forever for diners. No credit card required.",
            )}
          </p>
          <p className="ob-alt">
            {t("Vous avez déjà un passeport?", "Already have a passport?")}{" "}
            <Link href="/sign-in?next=%2Fonboarding">
              {t("Se connecter", "Sign in")}
            </Link>
          </p>
        </form>
      )}
      {stage !== "verify" && (
        <div className="ob-actions ob-account-back">
          <button type="button" className="ob-btn ob-btn-ghost" onClick={onBack}>
            {t("Retour", "Back")}
          </button>
        </div>
      )}
    </section>
  );
}
