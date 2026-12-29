"use client";
import { Show, SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useText } from "./language";

const allowlist =
  /^\/(join|onboarding|explore|staff|dashboard|admin|restaurants\/start|me(\/(passport|rewards|saved|invites|preferences|nominations|invite|profile))?|invite\/[a-f0-9-]{36}|q\/[a-f0-9-]{36})$/;

export default function Login() {
  const t = useText();
  const target = useSearchParams().get("next") || "/me/passport";
  const safe = allowlist.test(target) ? target : "/me/passport";
  return (
    <main className="wrap narrow">
      <Show
        when="signed-in"
        fallback={
          <SignIn
            routing="hash"
            withSignUp
            forceRedirectUrl={safe}
            signUpForceRedirectUrl={safe}
          />
        }
      >
        <section className="panel center">
          <h2>{t("Vous êtes connecté", "You are signed in")}</h2>
          <Link className="btn" href={safe}>
            {t("Continuer", "Continue")}
          </Link>
        </section>
      </Show>
    </main>
  );
}
