import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const clerkReady = Boolean(
  process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
);

// Onboarding starts before account creation (chapters 1-2 are public); the
// account step signs up with Clerk and is saved against the session it creates.
const isProtectedRoute = createRouteMatcher([
  "/invite/:path*",
  "/me(.*)",
  "/explore(.*)",
  "/q/:path*",
  "/staff(.*)",
  "/dashboard(.*)",
  "/admin(.*)",
  "/restaurants/start(.*)",
]);

const middleware = clerkMiddleware(
  async (auth, req) => {
    if (!isProtectedRoute(req)) return;
    const { userId } = await auth();
    if (userId) return;
    const signIn = req.nextUrl.clone();
    signIn.pathname = "/sign-in";
    signIn.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(signIn);
  },
  process.env.APP_ORIGIN
    ? { authorizedParties: [process.env.APP_ORIGIN] }
    : undefined,
);

export default clerkReady
  ? middleware
  : function proxy() {
      return NextResponse.next();
    };

export const config = {
  matcher: [
    "/api/:path*",
    "/sign-in/:path*",
    "/join/:path*",
    "/staff/:path*",
    "/me/:path*",
    "/dashboard/:path*",
    "/admin/:path*",
    "/q/:path*",
    "/restaurants/:path*",
    "/invite/:path*",
    "/explore/:path*",
    "/onboarding/:path*",
  ],
};
