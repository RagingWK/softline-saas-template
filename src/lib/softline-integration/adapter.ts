import "server-only";

import { IntegrationSetupError, type SoftlineAdapter } from "./runtime";

// Implemente cada metodo com as transacoes e o modelo multi-tenant do SaaS.
export const softlineAdapter: SoftlineAdapter = {
  async provision() {
    throw new IntegrationSetupError("Implemente provisionamento idempotente por subscriptionId.");
  },
  async updateSubscriptionStatus() {
    throw new IntegrationSetupError("Implemente bloqueio e liberacao da assinatura local.");
  },
  async findOwnerAccess() {
    throw new IntegrationSetupError("Implemente a consulta tenant + owner + assinatura ativa.");
  },
  async consumeSsoJti() {
    throw new IntegrationSetupError("Implemente consumo atomico e unico do jti do SSO.");
  },
  async createOwnerSession() {
    throw new IntegrationSetupError("Implemente sessao local opaca, revogavel e armazenada por hash.");
  },
  async resolveOwnerSession() {
    throw new IntegrationSetupError("Implemente a resolucao da sessao com tenant e assinatura ativa.");
  },
};
