"use client";

export function Tick({ className = "" }: { className?: string }) {
  return (
    <svg
      className={"ob-tick " + className}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3.2 8.4 6.4 11.6 12.8 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function rpcErrorMessage(
  code: string,
  t: (fr: string, en: string) => string,
) {
  if (code.startsWith("invalid"))
    return t(
      "Certaines réponses n'ont pas été acceptées. Revenez vérifier vos choix.",
      "Some answers weren't accepted. Go back and check your choices.",
    );
  if (code.startsWith("denied"))
    return t(
      "Votre compte ne peut pas continuer pour le moment.",
      "Your account can't continue right now.",
    );
  if (code.startsWith("login"))
    return t(
      "Votre session doit être confirmée. Rechargez la page et reconnectez-vous.",
      "Your session needs confirmation. Reload the page and sign in again.",
    );
  if (code.startsWith("closed"))
    return t(
      "La campagne d'invitation est terminée.",
      "The invitation campaign has ended.",
    );
  return t(
    "Nous n'avons pas pu terminer. Vos choix sont conservés — réessayez dans un instant.",
    "We couldn't finish. Your choices are safe — try again in a moment.",
  );
}
