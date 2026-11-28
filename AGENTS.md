# AGENTS.md — comece por aqui

Pocket Cloone: React 18 + Vite (`client/`), Express 5 (`server/`), Drizzle + Postgres,
domínio puro e conteúdo do método em `shared/`. Tudo em **português do Brasil**:
código, comentário, commit e texto de tela.

## Comandos

| O quê | Comando |
|---|---|
| Testes | `npm test` (sem banco, os testes `*.db.test.ts` são pulados) · com banco: `TEST_DATABASE_URL=<banco descartável> npm test` — **o teste apaga o schema public desse banco** |
| Tipos | `npm run check` |
| Build | `npm run build` · **`npm run smoke`** sobe o servidor a partir do `dist/` e confere que responde: rode antes de pedir revisão |
| Migration nova | mude `shared/schema.ts`, rode `npm run db:generate` e confira o `.sql` gerado · `npm run migrations:conferir` falha se faltar migration (o CI roda) · se o drizzle-kit parar numa pergunta (coluna renomeada?), gere em duas etapas: primeiro a remoção, depois o acréscimo |
| Aplicar migrations | `npm run db:migrate` |

## A regra que não pode ser esquecida: isolamento por conta

O cliente é uma pessoa. A conta dela é o limite de isolamento: **toda tabela tem
`conta_id` e toda consulta filtra por ele**. Não há middleware que faça isso por você.

- A conta vem da sessão (`contaDa(req)`), nunca de `req.body`.
- Rota da gestora usa `exigirGestor`; a pessoa do time tem sessão do tipo `pessoa` e não passa nele.
- Toda rota nova que lê ou grava por id ganha um caso no teste de isolamento (`tests/conta-e-time.db.test.ts` é o modelo).
- A pessoa do time que entra pelo link pessoal enxerga só a rotina e as ações dela, e nunca a conta inteira.
- Registro de outra conta devolve **404**, não 403.
- O pulso do time (`pulsos`) é anônimo de propósito: não guarde quem respondeu.
- A gestora nunca vê a nota individual do diagnóstico de ninguém do time. A média só aparece com `MINIMO_PARA_MEDIA_DO_TIME` (3) respostas.
- JSON importado por código que roda no servidor leva `with { type: "json" }` (o Node exige; o Vite aceita sem). O `npm run smoke` pega quando falta.

## O método manda no produto

- As regras estão em `shared/motor.ts` e `shared/regras.ts`. Tela e servidor usam as mesmas funções; não recalcule em outro lugar.
- O conteúdo (afirmações, cartas, missões) vem de `shared/conteudo/`. Não escreva texto do livro solto no código.
- O baralho é a **edição 2**: 56 cartas, 8 por engrenagem, e 7 missões. A edição de 77 cartas não é usada aqui.
- Ação só fica "feita" com prova. A régua de auditoria só aceita 0, 1 ou 3.
- Antes de mostrar cobrança de meta, passe pelo Teste da Ordem (`testeDaOrdem`).
- "Hoje" é o dia em Brasília (`agoraNoFuso` em `shared/datas.ts`), nunca `new Date()` cru. Datas trafegam como `AAAA-MM-DD`.
- Ação só fica "feita" com prova válida (`provaValida`: texto de 3+ letras ou foto). Só a gestora cria, edita e reabre; o dono começa e conclui.
- Na rotina, a pessoa marca só os combinados dela e só "feito"; "não feito" é registro da gestora. Combinado com prova "foto" só fica feito com a foto.

## Visual

O desenho aprovado está em `docs/prototipo/pocket-cloone-prototipo.html`, na moldura
da Área do Expert do Cloone. Os tokens estão em `client/src/estilo.css`. Tela nova
segue o protótipo; se ele não cobre o caso, use as mesmas peças (`cab`, `card`,
`faixa-esc`, `pilulas`, `abas`).

## Versionamento e entrega

Branch por tarefa, PR em rascunho, nada direto na `main`. O CI (`.github/workflows/ci.yml`) precisa ficar verde. Homologação, produção, segredos e backup: [`docs/OPERACAO.md`](docs/OPERACAO.md).
