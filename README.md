# Pocket Cloone

A versão de bolso do método **No Ritmo da Excelência**. É um produto separado do
Cloone, vendido para uma **pessoa**, e não para uma empresa: o gestor assina no
próprio CPF e gira o motor do time que lidera. O time entra de graça, pelo link
pessoal, sem senha.

- **Protótipo aprovado:** [`docs/prototipo/pocket-cloone-prototipo.html`](docs/prototipo/pocket-cloone-prototipo.html).
  Abra no navegador. São 16 telas navegáveis, com dados de exemplo.
- **Decisões do produto:** [`docs/DECISOES.md`](docs/DECISOES.md)
- **O que construir, em que ordem:** [`docs/PLANO.md`](docs/PLANO.md)
- **Regras para quem programa aqui (pessoas e agentes):** [`AGENTS.md`](AGENTS.md)
- **Como vai para produção e como saber quando quebra:** [`docs/OPERACAO.md`](docs/OPERACAO.md)

## Rodar

```bash
npm install
cp .env.example .env   # aponte DATABASE_URL para um Postgres
npm run db:migrate
npm test               # com TEST_DATABASE_URL, roda também os testes de banco
npm run smoke          # build + sobe o servidor do dist e confere que responde
npm run dev            # app na porta 5000 e API na 5001, recarregando ao salvar
```

## O que já existe

| Parte | Onde | Situação |
|---|---|---|
| Conteúdo do método (63 afirmações, faixas, 7 engrenagens, 56 cartas da edição 2, 7 missões) | `shared/conteudo/*.json` e `client/public/cartas/` | pronto |
| Regras do método (percentual, faixas, foco, distância gestor × time, régua 0-1-3, aderência, Teste da Ordem, armadilha do herói, NPS) | `shared/motor.ts`, `shared/regras.ts` | pronto, com testes |
| Banco (contas, times, pessoas e as tabelas das 7 engrenagens) | `shared/schema.ts`, `migrations/` | desenhado |
| Conta e time: cadastro, entrar e sair, time com até 30 pessoas, link pessoal sem senha, novo link, tirar do time, começar com outro time | `server/rotas/`, `server/sessao.ts`, `client/src/telas/` | pronto, com testes de banco |
| Diagnóstico: gestora e time respondem as 63 pelo app (cada toque salvo), resultado por engrenagem, faixa, foco e distância gestora × time; média do time só com 3 respostas | `server/rotas/diagnostico.ts`, `client/src/componentes/Questionario.tsx` | pronto, com testes de banco |
| Rotina: combinados com dia, dono, horário e prova (toque ou foto); a semana em grade com aderência; a pessoa marca no celular, com foto reduzida no aparelho | `server/rotas/rotina.ts`, `shared/rotina.ts`, `shared/datas.ts`, `client/src/telas/Rotina.tsx` | pronto, com testes de banco |
| Ações: a fazer, fazendo e feita com prova (texto ou foto); reabrir quando a prova não confere; ações nascendo da rotina que falhou e das cartas; "Suas ações" no celular | `server/rotas/acoes.ts`, `shared/acoes.ts`, `client/src/telas/Acoes.tsx` | pronto, com testes de banco |
| App (moldura, Entrar, Time, Painel de exemplo, Diagnóstico, Cartas e missões, tela da pessoa do time) | `client/` | as outras telas estão no protótipo |

## Origem

Nasceu do repositório do Cloone (`guyrpeixotoneto-ux/cloone`) em novembro de 2026.
O conteúdo foi copiado de lá: afirmações de `shared/motorQuestions.ts`, faixas de
`shared/motorMaturidade.ts`, cartas e missões de `docs/motor-da-excelencia/baralho-fisico/`.
Quando o livro mudar, atualize os JSON e suba a `versao` deles.
