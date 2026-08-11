import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { softlineAdapter } from "./adapter";
import { sessionCookieName } from "./runtime";

export async function getSoftlineSession() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(sessionCookieName())?.value || "";
  if (!cookieValue) return null;
  const session = await softlineAdapter.resolveOwnerSession({ cookieValue });
  return session?.active ? session : null;
}

export async function requireSoftlineSession() {
  const session = await getSoftlineSession();
  if (!session) redirect("/login?error=subscription");
  return session;
}
