# Novo projeto

1. Crie o repositorio pelo botao **Use this template**.
2. Escolha um slug tecnico definitivo. Renomear depois exige migracao.
3. Execute `softline:configure`.
4. Defina schemas e role SQL exclusivos no banco operacional.
5. Modele tenant, owner, membership, assinatura, sessoes e `jti` consumidos.
6. Implemente o adaptador em uma transacao por provisionamento.
7. Construa o primeiro fluxo operacional real antes de investir em marketing.
8. Crie o produto privado na Central e configure dominio, planos e segredo.
9. Rode doctor, testes, build e verificador remoto.
10. Publique o catalogo e ative vendas somente depois do health v2 online.

O template nao decide o ORM. Prisma, Drizzle ou SQL direto sao aceitos desde
que isolamento, transacoes, constraints e testes negativos sejam preservados.
No Supabase operacional compartilhado, crie schemas e role exclusivos e use a
role limitada no runtime. Nunca reutilize a role de outro SaaS nem `postgres`.
