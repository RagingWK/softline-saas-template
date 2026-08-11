import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const SOFTLINE_CONTRACT_VERSION = 2;

export type ProvisionInput = {
  customerName: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  personType: "pf" | "pj";
  documentType: "cpf" | "cnpj";
  document: string | null;
  legalName: string | null;
  tradeName: string;
  address: {
    zipCode: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    district: string | null;
    city: string | null;
    state: string | null;
  };
  planSlug: string;
  subscriptionId: string;
  externalCustomerId: string;
  status: "active";
  source: "central-site";
};

export type ProvisionResult = {
  organizationId: string;
  slug?: string | null;
  dashboardUrl: string;
  loginUrl?: string | null;
  publicBookingUrl?: string | null;
  ownerEmail: string;
  subscriptionId: string;
  status: "ACTIVE";
  planSlug: string;
};

export type SubscriptionStatus = "active" | "overdue" | "cancelled";

export type SoftlineAdapter = {
  provision(input: ProvisionInput): Promise<ProvisionResult>;
  updateSubscriptionStatus(input: { subscriptionId: string; status: SubscriptionStatus; reason: string }): Promise<void>;
  findOwnerAccess(input: { subscriptionId: string; email: string }): Promise<{ active: boolean; email: string } | null>;
  consumeSsoJti(input: { jti: string; expiresAt: Date }): Promise<boolean>;
  createOwnerSession(input: { subscriptionId: string; email: string }): Promise<{
    cookieValue: string;
    maxAgeSeconds?: number;
    redirectPath?: string;
  }>;
  resolveOwnerSession(input: { cookieValue: string }): Promise<{
    active: boolean;
    tenantId: string;
    subscriptionId: string;
    email: string;
  } | null>;
};

export class IntegrationSetupError extends Error {}

function requiredEnv(name: string) {
  const value = process.env[name]?.trim() || "";
  if (!value) throw new IntegrationSetupError(`Configure ${name}.`);
  return value;
}

export function productSlug() {
  const slug = requiredEnv("SOFTLINE_PRODUCT_SLUG");
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(slug)) throw new IntegrationSetupError("SOFTLINE_PRODUCT_SLUG invalido.");
  return slug;
}

export function integrationSecret() {
  const secret = requiredEnv("CENTRAL_PROVISIONING_SECRET");
  if (secret.length < 32) throw new IntegrationSetupError("CENTRAL_PROVISIONING_SECRET deve ter pelo menos 32 caracteres.");
  return secret;
}

export function sessionCookieName() {
  const name = requiredEnv("SOFTLINE_SESSION_COOKIE");
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(name)) throw new IntegrationSetupError("SOFTLINE_SESSION_COOKIE invalido.");
  return name;
}

export function centralUrl() {
  const url = new URL(requiredEnv("CENTRAL_APP_URL"));
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new IntegrationSetupError("CENTRAL_APP_URL deve usar HTTPS.");
  return url;
}

function secureEqual(left: string, right: string) {
  const actual = Buffer.from(left);
  const expected = Buffer.from(right);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function authorizeCentral(request: Request) {
  return secureEqual(request.headers.get("authorization") || "", `Bearer ${integrationSecret()}`);
}

export function noStoreJson(body: Record<string, unknown>, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function readSmallJson(request: Request, maximumBytes = 32_768) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maximumBytes) return null;
  const raw = await request.text();
  if (Buffer.byteLength(raw) > maximumBytes) return null;
  try { return JSON.parse(raw) as unknown; } catch { return null; }
}

const identifier = /^[a-zA-Z0-9_-]{8,140}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: unknown, maximum: number, required = false) {
  if (value === null || value === undefined) return required ? null : "";
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if ((required && !normalized) || normalized.length > maximum) return null;
  return normalized;
}

function optionalText(value: unknown, maximum: number) {
  if (value === null || value === undefined || value === "") return { ok: true, value: null as string | null };
  const normalized = text(value, maximum, true);
  return normalized === null
    ? { ok: false, value: null as string | null }
    : { ok: true, value: normalized as string | null };
}

export function parseProvisionInput(value: unknown): ProvisionInput | null {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : null;
  const address = input?.address && typeof input.address === "object" ? input.address as Record<string, unknown> : null;
  if (!input || !address || !identifier.test(String(input.subscriptionId || "")) || !identifier.test(String(input.externalCustomerId || ""))) return null;
  const customerName = text(input.customerName, 160, true);
  const ownerName = text(input.ownerName, 160, true);
  const ownerEmail = text(input.ownerEmail, 254, true)?.toLowerCase() || null;
  const phone = text(input.phone, 24) ?? null;
  const tradeName = text(input.tradeName, 160, true);
  const planSlug = text(input.planSlug, 40, true);
  const personType = input.personType === "pj" ? "pj" : input.personType === "pf" ? "pf" : null;
  const documentType = input.documentType === "cnpj" ? "cnpj" : input.documentType === "cpf" ? "cpf" : null;
  if (!customerName || !ownerName || !ownerEmail || !emailPattern.test(ownerEmail) || phone === null || !tradeName || !planSlug?.match(/^[a-z0-9-]{2,40}$/)) return null;
  if (!personType || !documentType || (personType === "pf" && documentType !== "cpf") || (personType === "pj" && documentType !== "cnpj")) return null;
  if (input.status !== "active" || input.source !== "central-site") return null;
  const document = optionalText(input.document, 20);
  const legalName = optionalText(input.legalName, 180);
  const zipCode = optionalText(address.zipCode, 12);
  const street = optionalText(address.street, 160);
  const number = optionalText(address.number, 30);
  const complement = optionalText(address.complement, 120);
  const district = optionalText(address.district, 100);
  const city = optionalText(address.city, 100);
  const state = optionalText(address.state, 2);
  if ([document, legalName, zipCode, street, number, complement, district, city, state].some((field) => !field.ok)) return null;
  return {
    customerName,
    ownerName,
    ownerEmail,
    phone,
    personType,
    documentType,
    document: document.value,
    legalName: legalName.value,
    tradeName,
    address: {
      zipCode: zipCode.value,
      street: street.value,
      number: number.value,
      complement: complement.value,
      district: district.value,
      city: city.value,
      state: state.value?.toUpperCase() || null,
    },
    planSlug,
    subscriptionId: String(input.subscriptionId),
    externalCustomerId: String(input.externalCustomerId),
    status: "active",
    source: "central-site",
  };
}

type AccessToken = {
  subscriptionId: string;
  email: string;
  productSlug: string;
  aud: string;
  jti: string;
  exp: number;
};

export function verifySsoToken(token: string, now = Date.now()): AccessToken | null {
  if (!token || token.length > 4096) return null;
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra) return null;
  const expected = createHmac("sha256", integrationSecret()).update(encoded).digest("base64url");
  if (!secureEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AccessToken;
    const expectedSlug = productSlug();
    if (payload.aud !== expectedSlug || payload.productSlug !== expectedSlug) return null;
    if (!identifier.test(payload.subscriptionId) || !emailPattern.test(payload.email) || !/^[0-9a-f-]{36}$/i.test(payload.jti)) return null;
    if (!Number.isFinite(payload.exp) || payload.exp <= now || payload.exp > now + 120_000) return null;
    return { ...payload, email: payload.email.trim().toLowerCase() };
  } catch { return null; }
}

export async function centralRequest(path: string, body?: Record<string, unknown>) {
  const base = centralUrl();
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("Destino fora da Central.");
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${integrationSecret()}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error || `Central respondeu HTTP ${response.status}.`);
  return payload;
}

export function fetchSoftlineManifest() {
  return centralRequest(`/api/central/manifest/${productSlug()}`);
}

export function authorizeFeature(input: { subscriptionId: string; tenantId: string; featureKey: string; requestId: string }) {
  return centralRequest("/api/integrations/features", { action: "authorize", productSlug: productSlug(), ...input });
}

export function settleFeature(input: { subscriptionId: string; tenantId: string; featureKey: string; requestId: string; status: "succeeded" | "failed" | "reversed" }) {
  return centralRequest("/api/integrations/features", { action: "settle", productSlug: productSlug(), ...input });
}
