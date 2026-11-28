import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registrarRotasDeConteudo } from "./rotas/conteudo.js";
import { pool } from "./db.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/saude", async (_req, res) => {
  let banco = "sem DATABASE_URL";
  if (pool) {
    try {
      await pool.query("select 1");
      banco = "ok";
    } catch {
      banco = "fora do ar";
    }
  }
  res.json({ ok: true, banco });
});

registrarRotasDeConteudo(app);

// Erros de API no formato { message }, como no Cloone.
app.use("/api", (_req, res) => res.status(404).json({ message: "Rota não encontrada" }));

if (process.env.NODE_ENV === "production") {
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  const cliente = path.resolve(aqui, "../../client") // dist/server/server → dist/client;
  app.use(express.static(cliente));
  app.get("/{*resto}", (_req, res) => res.sendFile(path.join(cliente, "index.html")));
}

const porta = Number(process.env.PORT ?? 5000);
app.listen(porta, () => console.log(`Pocket Cloone na porta ${porta}`));
