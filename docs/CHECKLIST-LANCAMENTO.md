# Checklist de lancamento

- [ ] slug, dominio e nome da env conferem com a Central;
- [ ] segredo exclusivo possui ao menos 32 caracteres nos dois projetos;
- [ ] banco usa schema e role exclusivos;
- [ ] runtime nao usa `postgres` nem acessa schema de outro produto;
- [ ] adaptador nao possui placeholders;
- [ ] provisionamento e concorrencia sao idempotentes;
- [ ] bloqueio cobre paginas, APIs, downloads e jobs;
- [ ] ao menos uma entrada privada usa `requireSoftlineSession` e os demais
      fluxos aplicam verificacao equivalente;
- [ ] SSO rejeita replay e sessao e revogavel;
- [ ] logout local preserva a Central;
- [ ] isolamento negativo entre tenants passou;
- [ ] recursos medidos liquidam corretamente;
- [ ] `npm run softline:doctor` passou;
- [ ] `npm run check` passou;
- [ ] health remoto v2 passou;
- [ ] Vercel Production e Preview usam bancos e segredos coerentes;
- [ ] catalogo, Stripe e venda continuam inativos ate a aprovacao final.
