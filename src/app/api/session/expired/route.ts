import { NextResponse } from "next/server";
import { auth, signOut } from "@/lib/auth";
import { isSessionRevoked } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Clears the cookie of a session that is no longer valid (account deleted or
 * suspended, password reset) and lands on /login. Pages can't do this
 * themselves: cookies are read-only while rendering, and leaving the cookie in
 * place makes /login and the dashboard redirect to each other forever.
 */
export async function GET(request: Request) {
  const session = await auth();
  // Only a revoked session is cleared, so a stray link can't sign anyone out.
  if (session?.user && (await isSessionRevoked(session.user).catch(() => false))) {
    await signOut({ redirect: false });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}
