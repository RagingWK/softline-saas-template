# Integracao Softline Sistemas

Este arquivo acompanha o kit instalado em projetos existentes. Leia tambem o
`AGENTS.md` do produto antes de alterar autenticacao, tenant ou sessoes.

## Contrato v2

- A Central controla conta comercial, plano, pagamento, assinatura e SSO.
- O SaaS controla tenant, usuarios internos, sessoes e dados operacionais.
- As quatro rotas `/api/central/*` sao server-side e usam segredo exclusivo.
- `subscriptionId` torna provisionamento e atualizacoes idempotentes.
- O adaptador precisa persistir tenant, owner, status, `jti` e sessao local.
- Logout no SaaS nao encerra a sessao comercial da Central.
- Nenhum segredo usa `NEXT_PUBLIC_*` e o SaaS nunca recebe chaves Stripe.

## Trabalho obrigatorio depois da instalacao

1. Implemente `src/lib/softline-integration/adapter.ts` com transacoes reais.
2. Mescle `.env.softline.example` no ambiente local e na Vercel sem versionar
   valores reais.
3. Proteja dashboard, APIs, jobs, arquivos e exports pelo tenant da sessao e
   pelo status local da assinatura.
4. Adapte o teste de contrato ao banco descartavel do produto e acrescente
   concorrencia, isolamento negativo, bloqueio, reativacao e replay de SSO.
5. Rode `npm run softline:doctor`, a suite do produto e o verificador remoto.

O checklist completo e a explicacao do adaptador permanecem no repositorio
oficial `RagingWK/softline-saas-template`.
