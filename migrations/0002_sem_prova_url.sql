CREATE TABLE "arquivos" (
	"id" serial PRIMARY KEY NOT NULL,
	"conta_id" integer NOT NULL,
	"enviado_por" integer,
	"tipo" text NOT NULL,
	"bytes" "bytea" NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "arquivos" ADD CONSTRAINT "arquivos_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arquivos" ADD CONSTRAINT "arquivos_enviado_por_pessoas_id_fk" FOREIGN KEY ("enviado_por") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "arquivos_conta_idx" ON "arquivos" USING btree ("conta_id");--> statement-breakpoint
ALTER TABLE "execucoes" DROP COLUMN "prova_url";