# Contribuindo

1. Crie uma branch a partir de `main`.
2. Mantenha o contrato generico: nenhum slug, dominio, segredo ou regra de
   negocio de um produto especifico deve entrar no template.
3. Atualize testes e documentacao junto com o codigo.
4. Execute `npm run softline:doctor` e `npm run check`.
5. Abra um pull request e aguarde o CI e a revisao do `CODEOWNERS`.

Mudancas incompativeis exigem uma nova versao principal. O instalador nunca
deve sobrescrever arquivos de um SaaS existente sem `--force` e backup.
