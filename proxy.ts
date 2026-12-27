import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
export default process.env.NEXT_PUBLIC_RESTO_MODE === "pilot" &&
process.env.CLERK_SECRET_KEY &&
process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
process.env.PILOT_ORIGIN
  ? clerkMiddleware({ authorizedParties: [process.env.PILOT_ORIGIN] })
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
  ],
};
