// Monta o app Express. Separado do index.ts para os testes subirem o mesmo app.
import express, { type NextFunction, type Request, type Response } from "express";
import type { Db } from "./db.js";
import { carregarSessao } from "./sessao.js";
import { registrarErro } from "./monitoramento.js";
import { registrarRotasDeConteudo } from "./rotas/conteudo.js";
import { registrarRotasDeConta } from "./rotas/conta.js";
import { registrarRotasDoTime } from "./rotas/time.js";
import { registrarLinkPessoal } from "./rotas/link.js";
import { registrarRotasDoDiagnostico } from "./rotas/diagnostico.js";
import { registrarRotasDaRotina } from "./rotas/rotina.js";
import { registrarRotasDasAcoes } from "./rotas/acoes.js";

export function criarApp(db: Db | null) {
  const app = express();
  app.disable("x-powered-by");
  // No Replit o app fica atrás de um proxy; o IP e o https vêm dele.
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "same-origin", // o link pessoal (/e/<token>) não vaza para outros sites
      "Permissions-Policy": "geolocation=(), microphone=()",
    });
    next();
  });
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/saude", async (_req, res) => {
    let banco = "sem DATABASE_URL";
    if (db) {
      try {
        await db.execute("select 1");
        banco = "ok";
      } catch {
        banco = "fora do ar";
      }
    }
    res.json({ ok: true, banco });
  });

  registrarRotasDeConteudo(app);

  if (db) {
    app.use(carregarSessao(db));
    registrarRotasDeConta(app, db);
    registrarRotasDoTime(app, db);
    registrarLinkPessoal(app, db);
    registrarRotasDoDiagnostico(app, db);
    registrarRotasDaRotina(app, db);
    registrarRotasDasAcoes(app, db);
  } else {
    app.use(["/api/conta", "/api/entrar", "/api/eu", "/api/time", "/api/times", "/api/diagnosticos", "/api/combinados", "/api/rotina", "/api/execucoes", "/api/arquivos", "/api/acoes", "/e"], (_req, res) => {
      res.status(503).json({ message: "Banco não configurado (DATABASE_URL)." });
    });
  }

  // Erros de API no formato { message }, como no Cloone.
  app.use("/api", (_req, res) => res.status(404).json({ message: "Rota não encontrada" }));
  app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(erro);
    const corpoInvalidoAntes = erro instanceof SyntaxError;
    if (!corpoInvalidoAntes) registrarErro(erro);
    if (res.headersSent) return;
    const corpoInvalido = erro instanceof SyntaxError;
    res.status(corpoInvalido ? 400 : 500).json({ message: corpoInvalido ? "Corpo da requisição inválido" : "Algo deu errado. Tente de novo." });
  });
  return app;
}
