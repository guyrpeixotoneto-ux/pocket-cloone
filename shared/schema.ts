// O banco do Pocket Cloone.
//
// O cliente é uma PESSOA (assinatura no CPF), não uma empresa. A conta é o
// limite de isolamento: toda tabela tem `conta_id` e toda consulta filtra por
// ele (ver AGENTS.md). Uma conta pode liderar vários times ao longo do tempo
// (troca de emprego); só um fica ativo, e o histórico dos outros fica guardado.
import { pgTable, serial, integer, text, boolean, timestamp, date, jsonb, numeric, uniqueIndex, index, customType } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

const criadoEm = () => timestamp("criado_em", { withTimezone: true }).defaultNow().notNull();

// ---------- conta e time ----------
export const contas = pgTable("contas", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  email: text("email").notNull(), // sempre minúsculo, sem espaços
  senhaHash: text("senha_hash").notNull(), // scrypt: "scrypt$<sal>$<hash>"
  whatsapp: text("whatsapp"),
  cargo: text("cargo"),
  assinaturaStatus: text("assinatura_status").notNull().default("teste"), // teste | ativa | cancelada | vencida
  assinaturaAte: timestamp("assinatura_ate", { withTimezone: true }),
  preferencias: jsonb("preferencias").$type<Record<string, boolean>>().notNull().default({}),
  criadoEm: criadoEm(),
}, (t) => [uniqueIndex("contas_email_un").on(t.email)]);

export const times = pgTable("times", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  nome: text("nome").notNull(),
  ativo: boolean("ativo").notNull().default(true),
  cicloInicio: date("ciclo_inicio"),
  criadoEm: criadoEm(),
}, (t) => [index("times_conta_idx").on(t.contaId)]);

/** Quem o gestor lidera. Entra pelo link pessoal, sem senha. O gestor também é uma pessoa do time. */
export const pessoas = pgTable("pessoas", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  nome: text("nome").notNull(),
  funcao: text("funcao"),
  whatsapp: text("whatsapp"),
  linkToken: text("link_token").notNull(),
  ehGestor: boolean("eh_gestor").notNull().default(false),
  ativa: boolean("ativa").notNull().default(true),
  criadoEm: criadoEm(),
}, (t) => [uniqueIndex("pessoas_link_un").on(t.linkToken), index("pessoas_conta_time_idx").on(t.contaId, t.timeId)]);

/**
 * Sessões. O cookie guarda o token; aqui fica só o sha256 dele.
 * tipo "gestor": a dona da conta (pessoa_id é o registro de gestor no time ativo).
 * tipo "pessoa": alguém do time que entrou pelo link pessoal; enxerga só o que é dela.
 */
export const sessoes = pgTable("sessoes", {
  id: serial("id").primaryKey(),
  tokenHash: text("token_hash").notNull(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  pessoaId: integer("pessoa_id").references(() => pessoas.id),
  tipo: text("tipo").notNull(), // gestor | pessoa
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
  criadoEm: criadoEm(),
}, (t) => [uniqueIndex("sessoes_token_un").on(t.tokenHash), index("sessoes_conta_idx").on(t.contaId)]);

// ---------- diagnóstico ----------
export const diagnosticos = pgTable("diagnosticos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  pessoaId: integer("pessoa_id").notNull().references(() => pessoas.id),
  visao: text("visao").notNull(), // gestor | time
  versaoConteudo: text("versao_conteudo").notNull(),
  concluidoEm: timestamp("concluido_em", { withTimezone: true }),
  criadoEm: criadoEm(),
}, (t) => [index("diagnosticos_conta_idx").on(t.contaId, t.timeId)]);

export const respostas = pgTable("respostas", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  diagnosticoId: integer("diagnostico_id").notNull().references(() => diagnosticos.id),
  afirmacaoId: text("afirmacao_id").notNull(), // ex.: "rotina-3", do shared/conteudo/afirmacoes.json
  nota: integer("nota").notNull(), // 1 a 5
}, (t) => [uniqueIndex("respostas_un").on(t.diagnosticoId, t.afirmacaoId)]);

// ---------- rotina ----------
export const combinados = pgTable("combinados", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  nome: text("nome").notNull(),
  donoId: integer("dono_id").notNull().references(() => pessoas.id),
  horario: text("horario").notNull(), // "06:45"
  dias: integer("dias").array().notNull(), // 1 = segunda … 7 = domingo
  prova: text("prova").notNull().default("toque"), // toque | foto
  padraoId: integer("padrao_id"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: criadoEm(),
}, (t) => [index("combinados_conta_idx").on(t.contaId, t.timeId)]);

export const execucoes = pgTable("execucoes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  combinadoId: integer("combinado_id").notNull().references(() => combinados.id),
  dia: date("dia").notNull(),
  feito: boolean("feito").notNull(),
  arquivoId: integer("arquivo_id").references(() => arquivos.id), // a foto da prova
  observacao: text("observacao"),
  marcadoPor: integer("marcado_por").references(() => pessoas.id),
  marcadoEm: timestamp("marcado_em", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("execucoes_un").on(t.combinadoId, t.dia)]);

/**
 * Fotos de prova. Provisório: ficam no Postgres, já reduzidas no aparelho
 * (até 1280 px, ~150 KB). Quando houver armazenamento de arquivos, migra.
 */
export const arquivos = pgTable("arquivos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  enviadoPor: integer("enviado_por").references(() => pessoas.id),
  tipo: text("tipo").notNull(), // image/jpeg | image/png | image/webp
  bytes: bytea("bytes").notNull(),
  criadoEm: criadoEm(),
}, (t) => [index("arquivos_conta_idx").on(t.contaId)]);

// ---------- ações ----------
export const acoes = pgTable("acoes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  titulo: text("titulo").notNull(),
  donoId: integer("dono_id").notNull().references(() => pessoas.id),
  prazo: date("prazo").notNull(),
  status: text("status").notNull().default("a_fazer"), // a_fazer | fazendo | feita
  origem: text("origem").notNull(), // reuniao | rotina | diagnostico | carta | cliente | auditoria | um_a_um | outro
  origemRef: text("origem_ref"), // de onde veio: "combinado:12", "carta:acoes-03", "engrenagem:acoes"
  provaCombinada: text("prova_combinada").notNull(),
  provaRegistrada: text("prova_registrada"),
  arquivoId: integer("arquivo_id").references(() => arquivos.id), // foto da prova, se houver
  criadaPor: integer("criada_por").references(() => pessoas.id),
  concluidaPor: integer("concluida_por").references(() => pessoas.id),
  concluidaEm: timestamp("concluida_em", { withTimezone: true }),
  motivoDaReabertura: text("motivo_da_reabertura"), // quando a gestora diz que a prova não confere
  criadoEm: criadoEm(),
}, (t) => [index("acoes_conta_idx").on(t.contaId, t.timeId, t.status)]);

// ---------- reunião, cartas e missões ----------
export const reunioes = pgTable("reunioes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  data: date("data").notNull(),
  iniciadaEm: timestamp("iniciada_em", { withTimezone: true }),
  encerradaEm: timestamp("encerrada_em", { withTimezone: true }),
  cartaId: text("carta_id"), // ex.: "acoes-01", da edição 2 do baralho
  leitorId: integer("leitor_id").references(() => pessoas.id),
  presentes: integer("presentes").array().notNull().default([]),
  decisoes: text("decisoes"),
}, (t) => [index("reunioes_conta_idx").on(t.contaId, t.timeId, t.data)]);

export const missoes = pgTable("missoes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  numero: integer("numero").notNull(), // 1 a 7
  inicio: date("inicio").notNull(),
  fim: date("fim").notNull(),
  passosFeitos: boolean("passos_feitos").array().notNull().default([false, false, false]),
  prova: text("prova"),
  concluidaEm: timestamp("concluida_em", { withTimezone: true }),
}, (t) => [uniqueIndex("missoes_un").on(t.timeId, t.numero)]);

// ---------- equipe ----------
export const conversas1a1 = pgTable("conversas_1a1", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  pessoaId: integer("pessoa_id").notNull().references(() => pessoas.id),
  data: date("data").notNull(),
  anotacoes: jsonb("anotacoes").$type<Record<string, string>>().notNull().default({}),
  acaoId: integer("acao_id").references(() => acoes.id),
});

export const reconhecimentos = pgTable("reconhecimentos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  deId: integer("de_id").notNull().references(() => pessoas.id),
  paraId: integer("para_id").notNull().references(() => pessoas.id),
  texto: text("texto").notNull(),
  criadoEm: criadoEm(),
});

/** Pulso anônimo: de propósito, sem pessoa_id. */
export const pulsos = pgTable("pulsos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  data: date("data").notNull(),
  nota: integer("nota").notNull(), // 0 a 10
  comentario: text("comentario"),
});

export const tarefasCriticas = pgTable("tarefas_criticas", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  nome: text("nome").notNull(),
});

export const saberes = pgTable("saberes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  tarefaId: integer("tarefa_id").notNull().references(() => tarefasCriticas.id),
  pessoaId: integer("pessoa_id").notNull().references(() => pessoas.id),
  nivel: integer("nivel").notNull(), // 0 não sabe · 1 em treino · 2 faz sozinho
}, (t) => [uniqueIndex("saberes_un").on(t.tarefaId, t.pessoaId)]);

// ---------- cliente ----------
export const vozDoCliente = pgTable("voz_do_cliente", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  tipo: text("tipo").notNull(), // reclamacao | elogio | sugestao | nota
  nota: integer("nota"), // 0 a 10, quando veio pela pesquisa
  texto: text("texto"),
  canal: text("canal").notNull(), // qr | whatsapp | balcao | rede_social | telefone
  status: text("status").notNull().default("aberta"), // aberta | respondida | virou_acao | resolvida
  acaoId: integer("acao_id").references(() => acoes.id),
  criadoEm: criadoEm(),
}, (t) => [index("voz_conta_idx").on(t.contaId, t.timeId, t.status)]);

// ---------- padrão e auditoria ----------
export const padroes = pgTable("padroes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  nome: text("nome").notNull(),
  donoId: integer("dono_id").notNull().references(() => pessoas.id),
  versao: integer("versao").notNull().default(0), // 0 = rascunho
  passos: jsonb("passos").$type<{ texto: string; fotoUrl?: string }[]>().notNull().default([]),
  revisadoEm: date("revisado_em"),
});

export const treinamentos = pgTable("treinamentos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  padraoId: integer("padrao_id").notNull().references(() => padroes.id),
  pessoaId: integer("pessoa_id").notNull().references(() => pessoas.id),
  versao: integer("versao").notNull(),
  em: date("em").notNull(),
}, (t) => [uniqueIndex("treinamentos_un").on(t.padraoId, t.pessoaId, t.versao)]);

export const verificacoes = pgTable("verificacoes", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  padraoId: integer("padrao_id").notNull().references(() => padroes.id),
  versaoDoPadrao: integer("versao_do_padrao").notNull(),
  data: date("data").notNull(),
  notas: integer("notas").array().notNull(), // régua 0-1-3, uma por passo
  resultado: integer("resultado").notNull(), // %
});

// ---------- meta ----------
export const indicadores = pgTable("indicadores", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  timeId: integer("time_id").notNull().references(() => times.id),
  nome: text("nome").notNull(),
  unidade: text("unidade").notNull(), // R$ | % | un
  meta: numeric("meta").notNull(),
  melhor: text("melhor").notNull(), // maior | menor
  donoId: integer("dono_id").notNull().references(() => pessoas.id),
  alavanca: text("alavanca").notNull(),
  engrenagem: text("engrenagem").notNull(),
  ativo: boolean("ativo").notNull().default(true),
});

export const lancamentos = pgTable("lancamentos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  indicadorId: integer("indicador_id").notNull().references(() => indicadores.id),
  semana: date("semana").notNull(), // segunda-feira da semana
  valor: numeric("valor").notNull(),
}, (t) => [uniqueIndex("lancamentos_un").on(t.indicadorId, t.semana)]);

// ---------- avisos ----------
export const avisos = pgTable("avisos", {
  id: serial("id").primaryKey(),
  contaId: integer("conta_id").notNull().references(() => contas.id),
  tipo: text("tipo").notNull(),
  titulo: text("titulo").notNull(),
  detalhe: text("detalhe"),
  destino: text("destino"), // tela do app
  lido: boolean("lido").notNull().default(false),
  criadoEm: criadoEm(),
}, (t) => [index("avisos_conta_idx").on(t.contaId, t.lido)]);
