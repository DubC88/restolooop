"use client";
import { ClerkProvider } from "@clerk/nextjs";
import { enUS, frFR } from "@clerk/localizations";
import { useLocale } from "./language";

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function Providers({ children }: { children: React.ReactNode }) {
  const { en } = useLocale();
  if (!publishableKey) return <>{children}</>;
  return (
    <ClerkProvider
      localization={en ? enUS : frFR}
      signInUrl="/sign-in"
      signUpUrl="/sign-in"
      appearance={{
        variables: {
          colorPrimary: "#0F372B",
          colorBackground: "#FFFCF7",
          fontFamily: "Lato, sans-serif",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
