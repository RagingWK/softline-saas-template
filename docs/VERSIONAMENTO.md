# Versionamento

O contrato usa versao maior para compatibilidade HTTP e a tag do repositorio
para identificar exatamente os arquivos do kit.

- mudanca de documentacao ou correcao compativel: nova tag patch;
- recurso opcional compativel: nova tag minor;
- payload, rota ou comportamento incompativel: nova versao maior do contrato;
- a Central declara contrato e tag vigente no manifesto privado;
- projetos existentes instalam uma tag explicita, nunca a branch mutavel.

## Atualizacao segura

1. crie uma branch no SaaS;
2. rode o instalador da nova tag com `--force`;
3. compare `softline-install-backup/` com os arquivos novos;
4. preserve a implementacao real de `adapter.ts` e as envs do produto;
5. rode doctor, testes de isolamento, build e verificador remoto;
6. atualize a versao registrada na documentacao do SaaS;
7. publique somente depois do health autenticado responder corretamente.

Nunca atualize todos os SaaS simultaneamente. Valide um produto, acompanhe os
logs e so depois replique a mesma tag aos demais.
