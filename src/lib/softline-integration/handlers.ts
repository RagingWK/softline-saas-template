import "server-only";

import { NextResponse } from "next/server";
import { softlineAdapter } from "./adapter";
import {
  authorizeCentral,
  noStoreJson,
  parseProvisionInput,
  productSlug,
  readSmallJson,
  sessionCookieName,
  SOFTLINE_CONTRACT_VERSION,
  verifySsoToken,
  type SubscriptionStatus,
} from "./runtime";

function unauthorized() {
  return noStoreJson({ error: "Integracao nao autorizada." }, 401);
}

export async function healthHandler(request: Request) {
  if (!authorizeCentral(request)) return unauthorized();
  return noStoreJson({
    ok: true,
    product: productSlug(),
    contractVersion: SOFTLINE_CONTRACT_VERSION,
    provisioningEndpoint: "/api/central/provision",
    endpoints: {
      health: "/api/central/health",
      provision: "/api/central/provision",
      subscriptionStatus: "/api/central/subscription-status",
      sso: "/api/central/sso",
    },
    capabilities: {
      idempotentProvisioning: true,
      replayProtectedSso: true,
      measuredFeatures: true,
    },
  });
}

export async function provisionHandler(request: Request) {
  if (!authorizeCentral(request)) return unauthorized();
  const input = parseProvisionInput(await readSmallJson(request));
  if (!input) return noStoreJson({ error: "Payload de provisionamento invalido." }, 400);
  try {
    const result = await softlineAdapter.provision(input);
    if (
      result.subscriptionId !== input.subscriptionId
      || result.ownerEmail.trim().toLowerCase() !== input.ownerEmail.trim().toLowerCase()
      || result.planSlug !== input.planSlug
      || result.status !== "ACTIVE"
      || !result.organizationId
      || !result.dashboardUrl
    ) return noStoreJson({ error: "Adaptador retornou contrato incompleto." }, 500);
    return noStoreJson(result);
  } catch (error) {
    console.error("softline provision failed", error instanceof Error ? error.message : "unknown");
    return noStoreJson({ error: "Nao foi possivel provisionar o tenant." }, 500);
  }
}

export async function subscriptionStatusHandler(request: Request) {
  if (!authorizeCentral(request)) return unauthorized();
  const body = await readSmallJson(request) as { subscriptionId?: unknown; status?: unknown; reason?: unknown } | null;
  const subscriptionId = String(body?.subscriptionId || "");
  const status = String(body?.status || "") as SubscriptionStatus;
  if (!/^[a-zA-Z0-9_-]{8,140}$/.test(subscriptionId) || !["active", "overdue", "cancelled"].includes(status)) {
    return noStoreJson({ error: "Status de assinatura invalido." }, 400);
  }
  try {
    await softlineAdapter.updateSubscriptionStatus({
      subscriptionId,
      status,
      reason: String(body?.reason || "central_subscription_update").slice(0, 120),
    });
    return noStoreJson({ ok: true, subscriptionId, status });
  } catch (error) {
    console.error("softline subscription sync failed", error instanceof Error ? error.message : "unknown");
    return noStoreJson({ error: "Nao foi possivel sincronizar a assinatura." }, 500);
  }
}

export async function ssoHandler(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  const payload = verifySsoToken(token);
  if (!payload) return NextResponse.redirect(new URL("/login?error=sso", request.url));
  try {
    const access = await softlineAdapter.findOwnerAccess({ subscriptionId: payload.subscriptionId, email: payload.email });
    if (!access?.active || access.email.trim().toLowerCase() !== payload.email) {
      return NextResponse.redirect(new URL("/login?error=subscription", request.url));
    }
    const consumed = await softlineAdapter.consumeSsoJti({ jti: payload.jti, expiresAt: new Date(payload.exp) });
    if (!consumed) return NextResponse.redirect(new URL("/login?error=replay", request.url));
    const session = await softlineAdapter.createOwnerSession({ subscriptionId: payload.subscriptionId, email: payload.email });
    const redirectPath = session.redirectPath?.startsWith("/") && !session.redirectPath.startsWith("//")
      ? session.redirectPath
      : "/dashboard";
    const response = NextResponse.redirect(new URL(redirectPath, request.url));
    response.cookies.set(sessionCookieName(), session.cookieValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: session.maxAgeSeconds || 60 * 60 * 8,
    });
    response.headers.set("cache-control", "no-store");
    response.headers.set("referrer-policy", "no-referrer");
    return response;
  } catch (error) {
    console.error("softline sso failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.redirect(new URL("/login?error=sso", request.url));
  }
}
