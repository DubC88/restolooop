import "server-only";

export function configured() {
  const e = process.env;
  return Boolean(
    e.CLERK_SECRET_KEY &&
      e.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      e.SUPABASE_URL &&
      e.SUPABASE_PUBLISHABLE_KEY,
  );
}

export function expectedIssuer() {
  const explicit = process.env.CLERK_ISSUER;
  if (explicit) return explicit.replace(/\/+$/, "");
  const encoded = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.split("_")[2];
  if (!encoded) return null;
  try {
    const host = atob(encoded).replace(/\$+$/, "");
    return host ? `https://${host}` : null;
  } catch {
    return null;
  }
}

export function sameIssuer(claim: unknown, expected: string | null) {
  return Boolean(
    expected &&
      typeof claim === "string" &&
      claim.replace(/\/+$/, "") === expected,
  );
}
