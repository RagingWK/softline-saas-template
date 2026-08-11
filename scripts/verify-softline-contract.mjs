const base = new URL(process.env.APP_URL || "");
const secret = process.env.CENTRAL_PROVISIONING_SECRET || "";
const expectedSlug = process.env.SOFTLINE_PRODUCT_SLUG || "";

if (!base.href || secret.length < 32 || !expectedSlug) {
  throw new Error("Configure APP_URL, CENTRAL_PROVISIONING_SECRET e SOFTLINE_PRODUCT_SLUG.");
}

const endpoint = new URL("/api/central/health", base);
const denied = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
if (denied.status !== 401) throw new Error(`Health sem segredo deveria responder 401, recebeu ${denied.status}.`);

const accepted = await fetch(endpoint, {
  headers: { authorization: `Bearer ${secret}` },
  cache: "no-store",
  signal: AbortSignal.timeout(10_000),
});
const body = await accepted.json().catch(() => null);
if (!accepted.ok || body?.ok !== true || body?.product !== expectedSlug || body?.contractVersion !== 2) {
  throw new Error("Contrato Softline v2 invalido.");
}
console.log(JSON.stringify({ ok: true, product: body.product, contractVersion: body.contractVersion, host: endpoint.host }));
