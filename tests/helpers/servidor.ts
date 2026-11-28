// Base dos testes de banco: zera o banco DESCARTÁVEL de TEST_DATABASE_URL,
// aplica as migrations e sobe o app numa porta livre.
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { conectar } from "../../server/db";
import { criarApp } from "../../server/app";

export const URL_DO_TESTE = process.env.TEST_DATABASE_URL;
// No CI os testes de banco são obrigatórios: sem banco, falha em vez de pular em silêncio.
if (process.env.CI && !URL_DO_TESTE) throw new Error("No CI, TEST_DATABASE_URL é obrigatório.");

export async function subirServidor() {
  const { pool, db } = conectar(URL_DO_TESTE);
  await db!.execute(sql`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`);
  await migrate(db!, { migrationsFolder: "migrations" });
  const servidor: Server = criarApp(db).listen(0);
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  return {
    base,
    db: db!,
    fechar: async () => {
      servidor.close();
      await pool!.end();
    },
  };
}

/** Um navegador mínimo: guarda o cookie de sessão entre as chamadas. */
export function navegador(base: () => string) {
  let cookie = "";
  return async (caminho: string, init: RequestInit & { json?: unknown } = {}) => {
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (cookie) headers.cookie = cookie;
    if (init.json !== undefined) headers["content-type"] = "application/json";
    const r = await fetch(base() + caminho, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body, redirect: "manual" });
    const sc = r.headers.get("set-cookie");
    if (sc) cookie = sc.split(";")[0].endsWith("=") ? "" : sc.split(";")[0];
    const texto = await r.text();
    let corpo: any = null;
    try {
      corpo = texto ? JSON.parse(texto) : null;
    } catch {
      corpo = texto;
    }
    return { status: r.status, corpo, local: r.headers.get("location"), cookie: sc };
  };
}
