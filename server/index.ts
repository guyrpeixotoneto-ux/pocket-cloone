import "./monitoramento.js"; // primeiro: liga o Sentry antes de tudo
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { criarApp } from "./app.js";
import { db } from "./db.js";

const app = criarApp(db);

if (process.env.NODE_ENV === "production") {
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  const cliente = path.resolve(aqui, "../../client"); // dist/server/server → dist/client
  app.use(express.static(cliente));
  app.get("/{*resto}", (_req, res) => res.sendFile(path.join(cliente, "index.html")));
}

const porta = Number(process.env.PORT ?? 5000);
app.listen(porta, () => console.log(`Pocket Cloone na porta ${porta}`));
