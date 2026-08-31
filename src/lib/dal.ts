import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSession } from "./session";

/**
 * Verifies the current request has a valid session, redirecting to /login
 * otherwise. Cached per-request so multiple call sites (layout, page, nested
 * components) don't each re-verify the JWT.
 */
export const verifySession = cache(async () => {
  const session = await readSession();
  if (!session?.userId) {
    redirect("/login");
  }
  return session;
});
