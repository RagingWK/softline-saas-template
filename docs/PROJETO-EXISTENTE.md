# Projeto existente

O instalador copia somente a camada Softline, as quatro rotas, o verificador e
o teste de contrato. Ele nao altera paginas, banco ou autenticacao existente.

Antes de instalar:

- confirme Next.js 16 ou superior;
- faca commit do estado atual;
- identifique tenant, owner, sessao e bloqueio existentes;
- localize rotas `/api/central/*` antigas;
- defina como migrar sem duplicar tenants.

```bash
npx --yes github:RagingWK/softline-saas-template#v2.0.0 install --target . --slug crm-core --name "Softline CRM" --app-url https://crm.softlinesistemas.online
```

Execute sem `--force`. Se houver colisao, compare os arquivos antigos com o
contrato v2. Use `--force` somente depois da revisao; o instalador cria backup.

Depois da copia, adapte o banco e mantenha as respostas HTTP do template. Nao
copie o adaptador de outro produto, pois schemas e modelos de sessao diferem.
