# AGENTS.md - Softline SaaS Template

Leia este arquivo antes de editar autenticacao, tenant, provisionamento, SSO,
sessoes, recursos medidos ou as rotas `/api/central/*`.

## Autoridade e limites

- A Central controla conta comercial, catalogo, planos, Stripe, assinatura,
  vigencia, bloqueio, provisionamento e emissao do SSO.
- O SaaS controla tenant, usuarios internos, sessoes locais e dados de negocio.
- O SaaS nunca consulta tabelas da Central e nunca recebe chaves Stripe.
- O owner vem da Central. Usuarios internos sao criados dentro do tenant.
- Segredos ficam apenas no servidor e nunca usam `NEXT_PUBLIC_*`.

## Contrato v2 inviolavel

- Preserve as quatro rotas em `src/app/api/central`.
- Health, provisionamento e status exigem o mesmo Bearer exclusivo configurado
  na Central e no SaaS.
- `subscriptionId` e a chave idempotente: uma repeticao nunca duplica tenant,
  owner, membership ou assinatura.
- SSO valida HMAC SHA-256, slug, audiencia, e-mail, assinatura, expiracao e
  `jti`; o consumo do `jti` precisa ser atomico e unico.
- Sessao local usa token aleatorio, cookie HTTP-only e hash persistido.
- Logout local nao apaga a sessao da Central.
- Bloqueio de assinatura ocorre no servidor e cobre pagina e API.
- Toda query usa tenant da sessao, nunca tenant enviado pelo navegador.

## Adaptador obrigatorio

`src/lib/softline-integration/adapter.ts` e o unico ponto especifico do banco.
Substitua todos os placeholders antes de configurar um slug real. O doctor
falha enquanto o provisionamento continuar com `IntegrationSetupError`.

Implemente e teste:

1. upsert transacional por `subscriptionId`;
2. owner e membership unicos dentro do tenant;
3. atualizacao idempotente de cadastro e plano;
4. bloqueio imediato em `overdue`/`cancelled`;
5. reativacao do mesmo tenant em `active`;
6. consulta owner + assinatura ativa;
7. tabela de `jti` com unicidade e expiracao;
8. sessao opaca, revogavel e armazenada por hash.
9. resolucao server-side da sessao com tenant e assinatura ativa.

`requireSoftlineSession()` e o guard minimo das paginas privadas. APIs, jobs,
downloads e exports devem aplicar a mesma verificacao antes de consultar dados.

## Banco operacional

Os produtos podem compartilhar o mesmo projeto Supabase fisico, mas cada SaaS
usa schemas e role SQL exclusivos: `<slug>_core`, `<slug>` e
`<slug>_runtime`. O runtime nunca usa `postgres`, nunca recebe privilegios nos
schemas dos outros produtos e nunca acessa o banco da Central. A conexao de
migration e separada da conexao limitada usada pela aplicacao.

## Recursos medidos

- Valide formato, duplicidade e cache local antes de `authorizeFeature`.
- Use um `requestId` UUID unico e reutilize-o em `settleFeature`.
- `succeeded` confirma consumo; `failed` preserva consumo de uma consulta valida
  sem resultado; `reversed` devolve credito apenas em falha tecnica anterior ao
  resultado do fornecedor.
- Chaves do fornecedor ficam somente no SaaS.

## Comandos

```bash
npm install
npm run softline:configure -- --slug produto-core --name "Softline Produto" --app-url https://produto.softlinesistemas.online
npm run softline:doctor
npm run check
node --env-file=.env.local scripts/verify-softline-contract.mjs
```

## Testes obrigatorios

- token ausente/incorreto;
- payload malformado e grande demais;
- provisionamento repetido e concorrente;
- isolamento negativo entre dois tenants;
- bloqueio, reativacao e cancelamento;
- SSO adulterado, expirado e replay;
- cookie e revogacao da sessao;
- recursos medidos e idempotencia;
- desktop/mobile dos fluxos reais do produto.

O template nao e um changelog. Nao registre deploy IDs, senhas ou incidentes
temporarios aqui.
