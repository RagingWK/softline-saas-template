# Adaptador de persistencia

## Provisionamento

Use `subscriptionId` como chave unica e execute em transacao:

1. localizar ou criar tenant;
2. atualizar identidade e endereco recebidos da Central;
3. localizar ou criar owner normalizado por e-mail;
4. garantir membership owner unica;
5. criar ou atualizar assinatura local;
6. aplicar plano e status;
7. retornar sempre o mesmo `organizationId` em retries.

## Status

`active` libera o tenant existente. `overdue` e `cancelled` bloqueiam todas as
rotas privadas no servidor. Nao apague dados ou historico financeiro.

## SSO

Consuma `jti` com constraint unica. Depois valide que assinatura, tenant,
membership e owner continuam ativos. Crie sessao local aleatoria e persista
somente o hash do token. Um SSO novo substitui a sessao owner anterior quando
isso fizer sentido para o produto.

`resolveOwnerSession` recebe o token opaco do cookie, compara o hash, confere
revogacao, validade, tenant e assinatura e devolve o contexto server-side. O
navegador nunca escolhe o `tenantId`.

## Isolamento

Todo registro operacional possui `tenantId` direto ou relacao obrigatoria.
Mesmo IDs globais precisam do filtro de tenant. Testes devem tentar acessar,
alterar, exportar e baixar arquivos de outro tenant.
