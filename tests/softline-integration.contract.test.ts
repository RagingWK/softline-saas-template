import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { healthHandler } from "@/lib/softline-integration/handlers";
import { parseProvisionInput, verifySsoToken } from "@/lib/softline-integration/runtime";

const previousSecret = process.env.CENTRAL_PROVISIONING_SECRET;
const previousSlug = process.env.SOFTLINE_PRODUCT_SLUG;

afterEach(() => {
  if (previousSecret === undefined) delete process.env.CENTRAL_PROVISIONING_SECRET;
  else process.env.CENTRAL_PROVISIONING_SECRET = previousSecret;
  if (previousSlug === undefined) delete process.env.SOFTLINE_PRODUCT_SLUG;
  else process.env.SOFTLINE_PRODUCT_SLUG = previousSlug;
});

function configure() {
  process.env.CENTRAL_PROVISIONING_SECRET = "s".repeat(32);
  process.env.SOFTLINE_PRODUCT_SLUG = "produto-core";
}

describe("contrato Softline v2", () => {
  it("protege health e anuncia todos os endpoints", async () => {
    configure();
    expect((await healthHandler(new Request("https://produto.test/api/central/health"))).status).toBe(401);
    const response = await healthHandler(new Request("https://produto.test/api/central/health", {
      headers: { authorization: `Bearer ${process.env.CENTRAL_PROVISIONING_SECRET}` },
    }));
    expect(await response.json()).toMatchObject({
      ok: true,
      product: "produto-core",
      contractVersion: 2,
      endpoints: { provision: "/api/central/provision", sso: "/api/central/sso" },
    });
  });

  it("valida SSO curto, audiencia, assinatura e assinatura HMAC", () => {
    configure();
    const payload = {
      subscriptionId: "subscription_123",
      email: "OWNER@EXAMPLE.COM",
      productSlug: "produto-core",
      aud: "produto-core",
      jti: "00000000-0000-4000-8000-000000000001",
      exp: Date.now() + 60_000,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", process.env.CENTRAL_PROVISIONING_SECRET!).update(encoded).digest("base64url");
    expect(verifySsoToken(`${encoded}.${signature}`)).toMatchObject({ email: "owner@example.com" });
    expect(verifySsoToken(`${encoded}.adulterada`)).toBeNull();
  });

  it("normaliza o provisionamento e rejeita tipos inconsistentes", () => {
    const valid = {
      customerName: "Empresa Teste",
      ownerName: "Responsavel",
      ownerEmail: "owner@example.com",
      phone: "11999999999",
      personType: "pj",
      documentType: "cnpj",
      document: "27865757000102",
      legalName: "Empresa Teste Ltda",
      tradeName: "Empresa Teste",
      address: { zipCode: "01001000", street: "Praca da Se", number: "100", complement: null, district: "Se", city: "Sao Paulo", state: "sp" },
      planSlug: "mensal",
      subscriptionId: "subscription_123",
      externalCustomerId: "customer_123",
      status: "active",
      source: "central-site",
    };
    expect(parseProvisionInput(valid)).toMatchObject({ ownerEmail: "owner@example.com", address: { state: "SP" } });
    expect(parseProvisionInput({ ...valid, personType: "pf", documentType: "cnpj" })).toBeNull();
  });
});
