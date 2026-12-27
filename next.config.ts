import type { NextConfig } from "next";

const mode = process.env.RESTO_MODE;
if (!mode || !["demo", "pilot"].includes(mode))
  throw Error("Set RESTO_MODE to demo or pilot");
if (
  mode === "demo" &&
  Object.keys(process.env).some(
    (k) =>
      /^(NEXT_PUBLIC_)?(CLERK_|SUPABASE_|DATABASE_URL|PILOT_)/.test(k) &&
      process.env[k],
  )
)
  throw Error("Remove pilot settings from demo");
if (
  mode === "pilot" &&
  (process.env.DEMO_ORIGIN ||
    process.env.CLERK_SECRET_KEY?.startsWith("sk_test") ||
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test"))
)
  throw Error("Mixed pilot configuration");
const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_RESTO_MODE: mode },
  devIndicators: false,
  distDir: ".next-" + mode,
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
