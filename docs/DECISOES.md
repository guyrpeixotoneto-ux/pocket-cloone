# Decisões do produto

Registro do que foi decidido com o dono, em 28/11/2026, ao desenhar o protótipo.

| Decisão | O que ficou | Por quê |
|---|---|---|
| Para quem | Uma **pessoa**: o gestor que lidera um time de 2 a 30 pessoas. A assinatura é no CPF. | O produto ajuda o gestor a usar o método sem a empresa comprar o Cloone inteiro. |
| A conta é de quem | Da pessoa. Se ela mudar de emprego, leva o histórico e começa com outro time. | Coerente com a venda para pessoa física. |
| O time | Entra de graça, pelo link pessoal, sem senha, e vê só o que é dele. | Quem só marca a rotina não deve ter atrito. |
| Relação com o Cloone | Produto independente: repositório, banco e login próprios. O Cloone aparece como "Sua empresa quer o sistema inteiro?". | Venda separada, sem dependência técnica. |
| Layout | Moldura da Área do Expert do Cloone: menu lateral branco, títulos em duas cores, faixa escura, pílulas e cartões brancos. Tema claro. | Pedido do dono, com a imagem da tela Recursos como referência. |
| Baralho | **Edição 2**: 56 cartas, 8 por engrenagem, com as ilustrações da ovelha, mais 7 missões de duas semanas. | É a versão atual do baralho. |
| Escopo | Uma tela para cada uma das 7 engrenagens, mais Painel, Reunião, Evolução, Diagnóstico, Cartas, Time, Avisos, Conta e Primeiro acesso. | O dono pediu a versão completa. |
| Fora da primeira versão | IA, várias unidades, permissões por cargo, integrações e app nativo. | Ficam no Cloone. |

## Conta e time (28/11/2026)

- A gestora entra com **e-mail e senha** (scrypt). A pessoa do time entra pelo **link pessoal** e fica logada 30 dias naquele aparelho.
- **Novo link** derruba o antigo e as sessões abertas com ele. **Tirar do time** corta o acesso na hora.
- **Começar com outro time** guarda o time anterior (inativo) e invalida os links dele.
- Limite de **30 pessoas ativas** por time, contando a gestora.

## Diagnóstico (28/11/2026)

- Cada pessoa responde o **próprio** diagnóstico; cada toque fica salvo, dá para parar e voltar.
- A gestora vê a visão dela e a **média do time**, nunca a nota individual de alguém. A média só aparece com **3 respostas ou mais**, para ninguém ser identificado por exclusão.
- O resultado usa o diagnóstico concluído mais recente de cada pessoa no time ativo. Concluir e responder de novo abre o próximo ciclo.

## Rotina (28/11/2026)

- Combinado tem nome, dono (alguém do time), horário-limite, dias da semana e prova: **um toque** ou **foto**.
- Estado de cada dia: feito, não feito (passou do horário sem registro, ou a gestora marcou), pendente (hoje, antes do horário), futuro, ou não se aplica (fora dos dias ou antes de o combinado existir).
- **Aderência** = feitos ÷ devidos. O ritmo do livro é 80%.
- A pessoa marca só os combinados dela e só "feito" (e pode desfazer o de hoje). "Não feito" é registro da gestora.
- "Hoje" é o dia em Brasília.
- **Fotos de prova ficam no Postgres, provisoriamente**, reduzidas no aparelho (até 1280 px, JPEG 0,75). Só quem mandou e a gestora veem.

## Ações (28/11/2026)

- Toda ação tem dono (alguém do time), prazo e a **prova combinada** na hora de abrir.
- Só fica **feita** com prova registrada: um texto de verdade ou uma foto. Sem prova, continua aberta.
- A gestora abre, edita e **reabre** quando a prova não confere, dizendo o que falta. O dono só começa e conclui.
- Cada pessoa vê só as ações dela. A gestora vê todas.
- Ações nascem de: reunião, rotina que falhou, diagnóstico, carta, cliente, auditoria, conversa 1:1 ou outro. A origem fica registrada (ex.: qual combinado, qual carta).
- Pede atenção: vencida, vence hoje ou vence amanhã.

## Em aberto

- **Preço** da assinatura e se há plano anual. A tela mostra "R$ —".
- **Nome** do produto. O repositório se chama `pocket-cloone`; o protótipo usa "Cloone · Motor de Bolso".
- **Pagamento:** qual meio de pagamento e quem emite o recibo.
- **WhatsApp:** qual serviço manda os lembretes e os links do time.
- **Ponte com o Cloone:** se e quando a empresa poderá importar os dados do gestor.
- **Armazenamento de arquivos:** tirar as fotos de prova do Postgres (Replit Object Storage, S3 ou outro).
- **Recuperar senha:** depende do serviço de e-mail.
- **Limite de tentativas no login:** ainda não existe; entra antes de abrir para clientes.
- **Imagens das cartas:** as daqui são reduzidas (300 px). As originais estão em `docs/motor-da-excelencia/baralho-fisico/imagens/` no Cloone.
