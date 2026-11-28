## O que muda

<!-- Uma ou duas frases, do ponto de vista de quem usa. -->

## Risco

<!-- Baixo / Médio / Alto, e por quê. Mexe em conta, sessão, isolamento entre contas, migration ou pagamento? Então é Médio ou Alto. -->

## Como foi verificado

- [ ] `npm run check`, `npm test` (com `TEST_DATABASE_URL`) e `npm run smoke` passam
- [ ] Rota nova que lê ou grava por id tem caso de isolamento entre contas
- [ ] Regra crítica retirada de propósito deixou o teste vermelho (qual?)
- [ ] Fluxo testado no navegador, no computador e no celular
- [ ] `docs/DECISOES.md` atualizado, se houve decisão de produto

## Migration

<!-- Tem migration? Ela mexe em dado que já existe? Como desfazer? -->
