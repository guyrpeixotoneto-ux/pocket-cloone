// O link pessoal: quem é do time abre /e/<token> no celular e já entra, sem senha.
import type { Express } from "express";
import { and, eq } from "drizzle-orm";
import { pessoas, times } from "../../shared/schema.js";
import type { Db } from "../db.js";
import { abrirSessao } from "../sessao.js";

export function registrarLinkPessoal(app: Express, db: Db) {
  app.get("/e/:token", async (req, res) => {
    const token = String(req.params.token ?? "");
    if (token.length < 20) return void res.redirect("/#link-invalido");
    const [p] = await db
      .select({ id: pessoas.id, contaId: pessoas.contaId, ehGestor: pessoas.ehGestor })
      .from(pessoas)
      .innerJoin(times, and(eq(times.id, pessoas.timeId), eq(times.contaId, pessoas.contaId)))
      .where(and(eq(pessoas.linkToken, token), eq(pessoas.ativa, true), eq(times.ativo, true)))
      .limit(1);
    // Link trocado, pessoa desativada ou time antigo: não entra.
    if (!p || p.ehGestor) return void res.redirect("/#link-invalido");
    await abrirSessao(db, res, { contaId: p.contaId, pessoaId: p.id, tipo: "pessoa" });
    res.redirect("/#hoje");
  });
}
