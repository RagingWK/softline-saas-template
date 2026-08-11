# Softline SaaS Template

Template oficial do contrato v2 entre a Central Softline Sistemas e os SaaS
operacionais. Serve para criar um projeto Next.js novo ou instalar somente a
integracao em um projeto existente.

O repositorio nao contem segredos, Price IDs, credenciais Stripe ou conexoes de
banco. Cada SaaS continua responsavel pelo proprio tenant, equipe, dados,
sessoes e regras de negocio.

O template automatiza o contrato de integracao. A criacao do schema, a
implementacao do adaptador e as credenciais Vercel continuam deliberadamente
especificas de cada produto e precisam passar pela revisao de seguranca.

## Novo projeto

1. No GitHub, use **Use this template** e crie o repositorio do produto.
2. Clone o novo repositorio.
3. Configure a identidade tecnica:

```bash
npm install
npm run softline:configure -- --slug crm-core --name "Softline CRM" --app-url https://crm.softlinesistemas.online
```

4. Implemente `src/lib/softline-integration/adapter.ts` usando o banco real.
5. Crie o produto na Central, configure o mesmo segredo nas duas Vercel e rode:

```bash
npm run softline:doctor
npm run check
node --env-file=.env.local scripts/verify-softline-contract.mjs
```

O verificador exige que o health negue acesso sem segredo e confirme o slug,
o contrato v2 e os quatro endpoints canonicos quando autenticado.

## Projeto existente

Na raiz do SaaS Next.js:

```bash
npx --yes github:RagingWK/softline-saas-template#v2.0.1 install --target . --slug crm-core --name "Softline CRM" --app-url https://crm.softlinesistemas.online
```

O instalador verifica todas as colisoes antes de escrever. Ele nao sobrescreve
arquivos por padrao. `--force` exige decisao explicita e cria uma copia em
`softline-install-backup/` antes de substituir.

Depois, implemente o adaptador e mescle `.env.softline.example` no seu
`.env.local` e nas variaveis da Vercel. Nunca versione o valor do segredo.

Use sempre uma tag nos projetos existentes. Para atualizar o kit, crie uma
branch, instale a nova tag com `--force`, recupere do backup qualquer adaptador
especifico do produto e revise o diff antes de executar testes ou publicar.

## Contratos entregues

| Rota | Responsabilidade |
| --- | --- |
| `GET /api/central/health` | contrato, slug, endpoints e capacidades |
| `POST /api/central/provision` | tenant e owner idempotentes por assinatura |
| `POST /api/central/subscription-status` | liberacao, atraso e cancelamento |
| `GET /api/central/sso` | login curto do owner com protecao contra replay |

O cliente de `runtime.ts` tambem consulta o manifesto privado e autoriza ou
liquida recursos medidos pela Central.

## Definicao de pronto

- provisionar duas vezes reutiliza o mesmo tenant;
- tenant A nao le nem altera tenant B;
- `overdue` e `cancelled` bloqueiam dashboard e APIs;
- SSO adulterado, expirado ou repetido falha;
- logout local nao encerra a sessao comercial da Central;
- validacao local ocorre antes de reservar franquia de fornecedor;
- testes, doctor, build e health remoto passam;
- produto permanece inativo na Central ate o checklist ficar completo.

Leia [AGENTS.md](AGENTS.md) e os runbooks em `docs/` antes de editar o contrato.
As regras de atualizacao estao em
[docs/VERSIONAMENTO.md](docs/VERSIONAMENTO.md).

## Governanca

O repositorio permanece publico para permitir instalacao por tag sem distribuir
credenciais de GitHub entre os times. Ele nao contem segredos nem codigo de
negocio dos produtos. Alteracoes entram por pull request, passam pelo CI e pela
revisao do proprietario definida em `CODEOWNERS`. Consulte
[SECURITY.md](SECURITY.md) antes de relatar uma vulnerabilidade.
