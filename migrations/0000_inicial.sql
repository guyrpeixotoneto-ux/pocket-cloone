CREATE TABLE "acoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"titulo" text NOT NULL,
	"dono_id" integer NOT NULL,
	"prazo" date NOT NULL,
	"status" text DEFAULT 'a_fazer' NOT NULL,
	"origem" text NOT NULL,
	"prova_combinada" text NOT NULL,
	"prova_registrada" text,
	"prova_url" text,
	"concluida_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "avisos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"tipo" text NOT NULL,
	"titulo" text NOT NULL,
	"detalhe" text,
	"destino" text,
	"lido" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "combinados" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"nome" text NOT NULL,
	"dono_id" integer NOT NULL,
	"horario" text NOT NULL,
	"dias" integer[] NOT NULL,
	"prova" text DEFAULT 'toque' NOT NULL,
	"padrao_id" integer,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"whatsapp" text,
	"cargo" text,
	"assinatura_status" text DEFAULT 'teste' NOT NULL,
	"assinatura_ate" timestamp with time zone,
	"preferencias" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversas_1a1" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"pessoa_id" integer NOT NULL,
	"data" date NOT NULL,
	"anotacoes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"acao_id" integer
);
--> statement-breakpoint
CREATE TABLE "diagnosticos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"pessoa_id" integer NOT NULL,
	"visao" text NOT NULL,
	"versao_conteudo" text NOT NULL,
	"concluido_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "execucoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"combinado_id" integer NOT NULL,
	"dia" date NOT NULL,
	"feito" boolean NOT NULL,
	"prova_url" text,
	"marcado_por" integer,
	"marcado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indicadores" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"nome" text NOT NULL,
	"unidade" text NOT NULL,
	"meta" numeric NOT NULL,
	"melhor" text NOT NULL,
	"dono_id" integer NOT NULL,
	"alavanca" text NOT NULL,
	"engrenagem" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lancamentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"indicador_id" integer NOT NULL,
	"semana" date NOT NULL,
	"valor" numeric NOT NULL
);
--> statement-breakpoint
CREATE TABLE "missoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"inicio" date NOT NULL,
	"fim" date NOT NULL,
	"passos_feitos" boolean[] DEFAULT '{false,false,false}' NOT NULL,
	"prova" text,
	"concluida_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "padroes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"nome" text NOT NULL,
	"dono_id" integer NOT NULL,
	"versao" integer DEFAULT 0 NOT NULL,
	"passos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"revisado_em" date
);
--> statement-breakpoint
CREATE TABLE "pessoas" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"nome" text NOT NULL,
	"funcao" text,
	"whatsapp" text,
	"link_token" text NOT NULL,
	"eh_gestor" boolean DEFAULT false NOT NULL,
	"ativa" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pulsos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"data" date NOT NULL,
	"nota" integer NOT NULL,
	"comentario" text
);
--> statement-breakpoint
CREATE TABLE "reconhecimentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"de_id" integer NOT NULL,
	"para_id" integer NOT NULL,
	"texto" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "respostas" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"diagnostico_id" integer NOT NULL,
	"afirmacao_id" text NOT NULL,
	"nota" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reunioes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"data" date NOT NULL,
	"iniciada_em" timestamp with time zone,
	"encerrada_em" timestamp with time zone,
	"carta_id" text,
	"leitor_id" integer,
	"presentes" integer[] DEFAULT '{}' NOT NULL,
	"decisoes" text
);
--> statement-breakpoint
CREATE TABLE "saberes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"tarefa_id" integer NOT NULL,
	"pessoa_id" integer NOT NULL,
	"nivel" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarefas_criticas" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"nome" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "times" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"nome" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"ciclo_inicio" date,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "treinamentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"padrao_id" integer NOT NULL,
	"pessoa_id" integer NOT NULL,
	"versao" integer NOT NULL,
	"em" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verificacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"padrao_id" integer NOT NULL,
	"versao_do_padrao" integer NOT NULL,
	"data" date NOT NULL,
	"notas" integer[] NOT NULL,
	"resultado" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "voz_do_cliente" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"time_id" integer NOT NULL,
	"tipo" text NOT NULL,
	"nota" integer,
	"texto" text,
	"canal" text NOT NULL,
	"status" text DEFAULT 'aberta' NOT NULL,
	"acao_id" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_dono_id_pessoas_id_fk" FOREIGN KEY ("dono_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avisos" ADD CONSTRAINT "avisos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combinados" ADD CONSTRAINT "combinados_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combinados" ADD CONSTRAINT "combinados_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combinados" ADD CONSTRAINT "combinados_dono_id_pessoas_id_fk" FOREIGN KEY ("dono_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversas_1a1" ADD CONSTRAINT "conversas_1a1_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversas_1a1" ADD CONSTRAINT "conversas_1a1_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversas_1a1" ADD CONSTRAINT "conversas_1a1_acao_id_acoes_id_fk" FOREIGN KEY ("acao_id") REFERENCES "public"."acoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosticos" ADD CONSTRAINT "diagnosticos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosticos" ADD CONSTRAINT "diagnosticos_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosticos" ADD CONSTRAINT "diagnosticos_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "execucoes" ADD CONSTRAINT "execucoes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "execucoes" ADD CONSTRAINT "execucoes_combinado_id_combinados_id_fk" FOREIGN KEY ("combinado_id") REFERENCES "public"."combinados"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "execucoes" ADD CONSTRAINT "execucoes_marcado_por_pessoas_id_fk" FOREIGN KEY ("marcado_por") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicadores" ADD CONSTRAINT "indicadores_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicadores" ADD CONSTRAINT "indicadores_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicadores" ADD CONSTRAINT "indicadores_dono_id_pessoas_id_fk" FOREIGN KEY ("dono_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_indicador_id_indicadores_id_fk" FOREIGN KEY ("indicador_id") REFERENCES "public"."indicadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "missoes" ADD CONSTRAINT "missoes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "missoes" ADD CONSTRAINT "missoes_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "padroes" ADD CONSTRAINT "padroes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "padroes" ADD CONSTRAINT "padroes_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "padroes" ADD CONSTRAINT "padroes_dono_id_pessoas_id_fk" FOREIGN KEY ("dono_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pessoas" ADD CONSTRAINT "pessoas_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pessoas" ADD CONSTRAINT "pessoas_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pulsos" ADD CONSTRAINT "pulsos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pulsos" ADD CONSTRAINT "pulsos_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconhecimentos" ADD CONSTRAINT "reconhecimentos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconhecimentos" ADD CONSTRAINT "reconhecimentos_de_id_pessoas_id_fk" FOREIGN KEY ("de_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconhecimentos" ADD CONSTRAINT "reconhecimentos_para_id_pessoas_id_fk" FOREIGN KEY ("para_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respostas" ADD CONSTRAINT "respostas_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "respostas" ADD CONSTRAINT "respostas_diagnostico_id_diagnosticos_id_fk" FOREIGN KEY ("diagnostico_id") REFERENCES "public"."diagnosticos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reunioes" ADD CONSTRAINT "reunioes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reunioes" ADD CONSTRAINT "reunioes_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reunioes" ADD CONSTRAINT "reunioes_leitor_id_pessoas_id_fk" FOREIGN KEY ("leitor_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saberes" ADD CONSTRAINT "saberes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saberes" ADD CONSTRAINT "saberes_tarefa_id_tarefas_criticas_id_fk" FOREIGN KEY ("tarefa_id") REFERENCES "public"."tarefas_criticas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saberes" ADD CONSTRAINT "saberes_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas_criticas" ADD CONSTRAINT "tarefas_criticas_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas_criticas" ADD CONSTRAINT "tarefas_criticas_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "times" ADD CONSTRAINT "times_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treinamentos" ADD CONSTRAINT "treinamentos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treinamentos" ADD CONSTRAINT "treinamentos_padrao_id_padroes_id_fk" FOREIGN KEY ("padrao_id") REFERENCES "public"."padroes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treinamentos" ADD CONSTRAINT "treinamentos_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verificacoes" ADD CONSTRAINT "verificacoes_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verificacoes" ADD CONSTRAINT "verificacoes_padrao_id_padroes_id_fk" FOREIGN KEY ("padrao_id") REFERENCES "public"."padroes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voz_do_cliente" ADD CONSTRAINT "voz_do_cliente_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voz_do_cliente" ADD CONSTRAINT "voz_do_cliente_time_id_times_id_fk" FOREIGN KEY ("time_id") REFERENCES "public"."times"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voz_do_cliente" ADD CONSTRAINT "voz_do_cliente_acao_id_acoes_id_fk" FOREIGN KEY ("acao_id") REFERENCES "public"."acoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "acoes_conta_idx" ON "acoes" USING btree ("conta_id","time_id","status");--> statement-breakpoint
CREATE INDEX "avisos_conta_idx" ON "avisos" USING btree ("conta_id","lido");--> statement-breakpoint
CREATE INDEX "combinados_conta_idx" ON "combinados" USING btree ("conta_id","time_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contas_email_un" ON "contas" USING btree ("email");--> statement-breakpoint
CREATE INDEX "diagnosticos_conta_idx" ON "diagnosticos" USING btree ("conta_id","time_id");--> statement-breakpoint
CREATE UNIQUE INDEX "execucoes_un" ON "execucoes" USING btree ("combinado_id","dia");--> statement-breakpoint
CREATE UNIQUE INDEX "lancamentos_un" ON "lancamentos" USING btree ("indicador_id","semana");--> statement-breakpoint
CREATE UNIQUE INDEX "missoes_un" ON "missoes" USING btree ("time_id","numero");--> statement-breakpoint
CREATE UNIQUE INDEX "pessoas_link_un" ON "pessoas" USING btree ("link_token");--> statement-breakpoint
CREATE INDEX "pessoas_conta_time_idx" ON "pessoas" USING btree ("conta_id","time_id");--> statement-breakpoint
CREATE UNIQUE INDEX "respostas_un" ON "respostas" USING btree ("diagnostico_id","afirmacao_id");--> statement-breakpoint
CREATE INDEX "reunioes_conta_idx" ON "reunioes" USING btree ("conta_id","time_id","data");--> statement-breakpoint
CREATE UNIQUE INDEX "saberes_un" ON "saberes" USING btree ("tarefa_id","pessoa_id");--> statement-breakpoint
CREATE INDEX "times_conta_idx" ON "times" USING btree ("conta_id");--> statement-breakpoint
CREATE UNIQUE INDEX "treinamentos_un" ON "treinamentos" USING btree ("padrao_id","pessoa_id","versao");--> statement-breakpoint
CREATE INDEX "voz_conta_idx" ON "voz_do_cliente" USING btree ("conta_id","time_id","status");