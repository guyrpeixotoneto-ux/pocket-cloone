ALTER TABLE "acoes" ADD COLUMN "origem_ref" text;--> statement-breakpoint
ALTER TABLE "acoes" ADD COLUMN "arquivo_id" integer;--> statement-breakpoint
ALTER TABLE "acoes" ADD COLUMN "criada_por" integer;--> statement-breakpoint
ALTER TABLE "acoes" ADD COLUMN "concluida_por" integer;--> statement-breakpoint
ALTER TABLE "acoes" ADD COLUMN "motivo_da_reabertura" text;--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_arquivo_id_arquivos_id_fk" FOREIGN KEY ("arquivo_id") REFERENCES "public"."arquivos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_criada_por_pessoas_id_fk" FOREIGN KEY ("criada_por") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_concluida_por_pessoas_id_fk" FOREIGN KEY ("concluida_por") REFERENCES "public"."pessoas"("id") ON DELETE no action ON UPDATE no action;