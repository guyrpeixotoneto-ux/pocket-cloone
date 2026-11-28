# Operação

Como o Pocket Cloone vai do código para o cliente, e como saber quando algo quebra.
Hospedagem: **Replit**, como o Cloone.

## O caminho de uma mudança

```
branch → PR em rascunho → CI verde → revisão → merge na main → homologação → produção
```

1. **Branch por tarefa**, PR em rascunho. Nunca push direto na `main`.
2. **CI** (`.github/workflows/ci.yml`) roda em todo PR: tipos, migrations em dia com o schema, testes com Postgres e o smoke (o servidor sobe a partir do `dist/`). Vermelho não entra.
3. **Merge na `main`** só pelo PR, com o CI verde.
4. **Homologação** recebe a `main` e é onde o dono confere a mudança funcionando de verdade.
5. **Produção** recebe a mesma versão, por um gesto do dono, depois da homologação.

## Os dois ambientes no Replit

São **dois Repls** ligados ao mesmo repositório, cada um com o próprio banco e a própria publicação:

| | Homologação | Produção |
|---|---|---|
| Repl | `pocket-cloone-homologacao` | `pocket-cloone` |
| Banco | Postgres do Repl de homologação | Postgres do Repl de produção |
| Dados | de teste (pode zerar) | de clientes (nunca zerar) |
| `AMBIENTE` (Secrets) | `homologacao` | `producao` |
| Publicar | puxar a `main` e clicar em **Deploy** | puxar **a mesma versão** que passou na homologação e clicar em **Deploy** |

A publicação (`.replit`, seção `[deployment]`) faz o build e, ao subir, **aplica as migrations pendentes antes de ligar o servidor** (`npm run migrar:prod && npm start`). Migration nunca é rodada à mão em produção.

### Segredos (Secrets do Replit, nunca no repositório)

| Nome | Para quê |
|---|---|
| `DATABASE_URL` | O Replit cria ao ligar o Postgres do Repl |
| `SENTRY_DSN` | Erros vão para o Sentry. Sem ele, nada é enviado. |
| `AMBIENTE` | `homologacao` ou `producao` (separa os erros no Sentry) |

## Saber quando quebra

- **Sentry:** erro no servidor vira alerta. O corpo das requisições, os cookies e os cabeçalhos **não** são enviados (senha, link do time, dados das pessoas). Um projeto no Sentry, os dois ambientes separados por `AMBIENTE`.
- **Disponibilidade:** um monitor externo (UptimeRobot, Better Stack ou similar) chama `GET /api/saude` a cada minuto na produção e avisa no celular do dono. A resposta diz também se o banco está no ar: `{"ok":true,"banco":"ok"}`.

## Backup e restauração

- O Postgres gerenciado do Replit guarda cópias e permite voltar a um ponto no tempo. Confira na aba do banco o prazo de retenção do seu plano.
- **Backup que nunca foi restaurado não é backup.** Antes do primeiro cliente, e depois a cada três meses: restaure a produção num ponto no tempo **dentro do Repl de homologação**, suba o app e confira que uma conta conhecida entra e vê os dados. Anote a data e o tempo que levou no fim deste arquivo.

## Checklist do dono (uma vez)

- [ ] **Proteger a `main`:** GitHub → Settings → Rules → Rulesets → New branch ruleset. Alvo: `main`. Marcar *Restrict deletions*, *Block force pushes*, *Require a pull request before merging* e *Require status checks to pass*, com o check **Verificar** do CI.
- [ ] **Secret scanning e push protection:** GitHub → Settings → Code security → ligar *Secret Protection* (ou *Secret scanning* e *Push protection*, conforme o plano).
- [ ] **Dependabot alerts:** na mesma tela, ligar *Dependabot alerts*. Os PRs de atualização já estão configurados em `.github/dependabot.yml`.
- [ ] **Sentry:** criar o projeto (Node.js), copiar o DSN para `SENTRY_DSN` nos dois Repls.
- [ ] **Repls:** criar os dois a partir do GitHub, ligar o Postgres em cada um e definir `AMBIENTE`.
- [ ] **Monitor de disponibilidade** em `https://<endereço de produção>/api/saude`.
- [ ] **Primeira restauração de backup** testada (ver acima).

## Registro de restaurações testadas

| Data | De onde para onde | Tempo | Quem |
|---|---|---|---|
| | | | |
