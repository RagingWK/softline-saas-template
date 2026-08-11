# Politica de seguranca

## Escopo

O contrato v2 e a versao suportada. Falhas em autenticacao, isolamento de
tenant, provisionamento, bloqueio de assinatura, SSO, sessao, segredos ou
recursos medidos devem ser tratadas como seguranca.

## Relato responsavel

Nao abra uma issue publica com credenciais, payloads reais ou detalhes que
permitam explorar um produto. Envie o relato diretamente ao proprietario da
organizacao Softline Sistemas no GitHub, com passos minimos para reproducao e
sem dados de clientes.

Revogue imediatamente qualquer segredo exposto. Nunca reutilize o mesmo
`CENTRAL_PROVISIONING_SECRET` entre produtos.

## Requisitos para correcao

- teste de regressao cobrindo a falha;
- `npm run softline:doctor` e `npm run check` aprovados;
- revisao do proprietario pelo `CODEOWNERS`;
- nova tag quando o contrato ou o instalador mudar.

