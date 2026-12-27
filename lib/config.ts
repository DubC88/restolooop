import "server-only";
export function configured() {
  const e = process.env;
  return Boolean(
    e.CLERK_SECRET_KEY &&
    e.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    e.SUPABASE_URL &&
    e.SUPABASE_PUBLISHABLE_KEY &&
    e.CLERK_ISSUER &&
    /^https:\/\/[a-z0-9.-]+$/i.test(e.PILOT_ORIGIN || ""),
  );
}
