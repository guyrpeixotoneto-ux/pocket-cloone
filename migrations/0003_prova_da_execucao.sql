ALTER TABLE "execucoes" ADD COLUMN "arquivo_id" integer;--> statement-breakpoint
ALTER TABLE "execucoes" ADD COLUMN "observacao" text;--> statement-breakpoint
ALTER TABLE "execucoes" ADD CONSTRAINT "execucoes_arquivo_id_arquivos_id_fk" FOREIGN KEY ("arquivo_id") REFERENCES "public"."arquivos"("id") ON DELETE no action ON UPDATE no action;