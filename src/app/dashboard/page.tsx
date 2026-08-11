import { requireSoftlineSession } from "@/lib/softline-integration/guard";

export default async function DashboardPage() {
  const session = await requireSoftlineSession();
  return <main><section><h1>Painel operacional</h1><p>Tenant autenticado: {session.tenantId}</p></section></main>;
}
