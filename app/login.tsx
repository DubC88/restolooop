"use client";
import { ClerkProvider, SignIn, UserButton } from "@clerk/nextjs";
import { frFR, enUS } from "@clerk/localizations";
import { useSearchParams } from "next/navigation";
export default function Login({ en }: { en: boolean }) {
  const target = useSearchParams().get("next") || "/me/passport";
  const safe =
    /^\/(join|staff|admin|dashboard|me\/passport|restaurants\/start|invite\/[a-f0-9-]{36}|q\/[a-f0-9-]{36})$/.test(
      target,
    )
      ? target
      : "/me/passport";
  return (
    <main className="wrap narrow">
      <ClerkProvider
        localization={en ? enUS : frFR}
        appearance={{
          variables: {
            colorPrimary: "#0F372B",
            colorBackground: "#FFFCF7",
            fontFamily: "Lato",
          },
        }}
      >
        <UserButton />
        <SignIn
          routing="hash"
          withSignUp
          forceRedirectUrl={safe}
          signUpForceRedirectUrl={safe}
        />
      </ClerkProvider>
    </main>
  );
}
