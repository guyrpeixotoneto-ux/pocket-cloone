// Conta e time contra um Postgres de verdade.
// Roda com TEST_DATABASE_URL apontando para um banco DESCARTÁVEL: o teste apaga o schema public.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { conectar } from "../server/db";
import { criarApp } from "../server/app";

const URL_DO_TESTE = process.env.TEST_DATABASE_URL;
const descrever = URL_DO_TESTE ? describe : describe.skip;

let servidor: Server;
let base = "";
let fechar: () => Promise<void> = async () => {};

/** Um navegador mínimo: guarda o cookie de sessão entre as chamadas. */
function navegador() {
  let cookie = "";
  return async (caminho: string, init: RequestInit & { json?: unknown } = {}) => {
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (cookie) headers.cookie = cookie;
    if (init.json !== undefined) headers["content-type"] = "application/json";
    const r = await fetch(base + caminho, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body, redirect: "manual" });
    const sc = r.headers.get("set-cookie");
    if (sc) cookie = sc.split(";")[0].endsWith("=") ? "" : sc.split(";")[0];
    const texto = await r.text();
    let corpo: any = null;
    try { corpo = texto ? JSON.parse(texto) : null; } catch { corpo = texto; }
    return { status: r.status, corpo, local: r.headers.get("location"), cookie: sc };
  };
}

const cadastro = (email: string, extra: Record<string, unknown> = {}) => ({ nome: "Marina Souza", email, senha: "senha-forte-1", nomeDoTime: "Loja Centro", ...extra });

descrever("conta e time", () => {
  beforeAll(async () => {
    const { pool, db } = conectar(URL_DO_TESTE);
    await db!.execute(sql`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`);
    await migrate(db!, { migrationsFolder: "migrations" });
    servidor = criarApp(db).listen(0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    fechar = async () => { servidor.close(); await pool!.end(); };
  });
  afterAll(() => fechar());

  it("cadastra a gestora com o time e já entra", async () => {
    const nav = navegador();
    const r = await nav("/api/conta", { method: "POST", json: cadastro("  Marina@Exemplo.com ") });
    expect(r.status).toBe(201);
    expect(r.cookie).toMatch(/pc_sessao=.+HttpOnly/i);
    expect(r.corpo).toMatchObject({ tipo: "gestor", conta: { email: "marina@exemplo.com" }, time: { nome: "Loja Centro" } });
    const eu = await nav("/api/eu");
    expect(eu.status).toBe(200);
    const time = await nav("/api/time/pessoas");
    expect(time.corpo).toHaveLength(1);
    expect(time.corpo[0]).toMatchObject({ ehGestor: true, link: null });
  });

  it("recusa e-mail repetido, senha curta e corpo quebrado", async () => {
    const nav = navegador();
    expect((await nav("/api/conta", { method: "POST", json: cadastro("marina@exemplo.com") })).status).toBe(409);
    const curta = await nav("/api/conta", { method: "POST", json: cadastro("outra@exemplo.com", { senha: "123" }) });
    expect(curta.status).toBe(400);
    expect(curta.corpo.message).toMatch(/8 caracteres/);
    expect((await nav("/api/conta", { method: "POST", body: "{", headers: { "content-type": "application/json" } })).status).toBe(400);
  });

  it("entrar: a mesma resposta para e-mail inexistente e senha errada", async () => {
    const nav = navegador();
    const errada = await nav("/api/entrar", { method: "POST", json: { email: "marina@exemplo.com", senha: "errada-errada" } });
    const inexistente = await nav("/api/entrar", { method: "POST", json: { email: "ninguem@exemplo.com", senha: "errada-errada" } });
    expect(errada.status).toBe(401);
    expect(inexistente).toMatchObject({ status: 401, corpo: errada.corpo });
    const certa = await nav("/api/entrar", { method: "POST", json: { email: "MARINA@exemplo.com", senha: "senha-forte-1" } });
    expect(certa.status).toBe(200);
    await nav("/api/sair", { method: "POST" });
    expect((await nav("/api/eu")).status).toBe(401);
  });

  it("a pessoa do time entra pelo link e só vê o que é dela", async () => {
    const gestora = navegador();
    await gestora("/api/entrar", { method: "POST", json: { email: "marina@exemplo.com", senha: "senha-forte-1" } });
    const nova = await gestora("/api/time/pessoas", { method: "POST", json: { nome: "Júlia Alves", funcao: "Caixa" } });
    expect(nova.status).toBe(201);
    expect(nova.corpo.link).toMatch(/^\/e\/.{20,}$/);

    const julia = navegador();
    const entrou = await julia(nova.corpo.link);
    expect(entrou).toMatchObject({ status: 302, local: "/#hoje" });
    const eu = await julia("/api/eu");
    expect(eu.corpo).toEqual({ tipo: "pessoa", pessoa: { id: nova.corpo.id, nome: "Júlia Alves", funcao: "Caixa" }, time: expect.objectContaining({ nome: "Loja Centro" }), gestora: "Marina" });
    expect(JSON.stringify(eu.corpo)).not.toContain("@");
    expect((await julia("/api/time/pessoas")).status).toBe(403);
    expect((await julia("/api/time/pessoas", { method: "POST", json: { nome: "Intrusa" } })).status).toBe(403);
  });

  it("isola as contas: outra gestora não vê nem mexe no time de ninguém", async () => {
    const a = navegador();
    await a("/api/entrar", { method: "POST", json: { email: "marina@exemplo.com", senha: "senha-forte-1" } });
    const daA = (await a("/api/time/pessoas")).corpo.find((p: any) => !p.ehGestor);

    const b = navegador();
    await b("/api/conta", { method: "POST", json: cadastro("bruno@exemplo.com", { nome: "Bruno Lima", nomeDoTime: "Oficina" }) });
    const listaB = (await b("/api/time/pessoas")).corpo;
    expect(listaB.map((p: any) => p.id)).not.toContain(daA.id);
    expect((await b(`/api/time/pessoas/${daA.id}`, { method: "PATCH", json: { nome: "Roubada" } })).status).toBe(404);
    expect((await b(`/api/time/pessoas/${daA.id}/novo-link`, { method: "POST" })).status).toBe(404);
    expect((await a("/api/time/pessoas")).corpo.find((p: any) => p.id === daA.id).nome).toBe("Júlia Alves");
    // A conta vem da sessão: mandar conta_id no corpo não muda nada.
    const comConta = await b("/api/time/pessoas", { method: "POST", json: { nome: "Teste", contaId: 1, conta_id: 1, timeId: 1 } });
    expect(comConta.status).toBe(201);
    expect((await a("/api/time/pessoas")).corpo.map((p: any) => p.nome)).not.toContain("Teste");
  });

  it("novo link derruba o antigo e quem saiu do time perde o acesso na hora", async () => {
    const gestora = navegador();
    await gestora("/api/entrar", { method: "POST", json: { email: "marina@exemplo.com", senha: "senha-forte-1" } });
    const p = (await gestora("/api/time/pessoas", { method: "POST", json: { nome: "Rafael Lima" } })).corpo;
    const rafael = navegador();
    await rafael(p.link);
    expect((await rafael("/api/eu")).status).toBe(200);

    const novo = (await gestora(`/api/time/pessoas/${p.id}/novo-link`, { method: "POST" })).corpo;
    expect(novo.link).not.toBe(p.link);
    expect((await rafael("/api/eu")).status).toBe(401);
    expect((await navegador()(p.link)).local).toBe("/#link-invalido");

    const rafael2 = navegador();
    await rafael2(novo.link);
    expect((await rafael2("/api/eu")).status).toBe(200);
    await gestora(`/api/time/pessoas/${p.id}`, { method: "PATCH", json: { ativa: false } });
    expect((await rafael2("/api/eu")).status).toBe(401);
    expect((await navegador()(novo.link)).local).toBe("/#link-invalido");
  });

  it("a gestora não sai do próprio time, e o time tem no máximo 30 pessoas", async () => {
    const g = navegador();
    await g("/api/conta", { method: "POST", json: cadastro("cheio@exemplo.com") });
    const eu = (await g("/api/time/pessoas")).corpo[0];
    expect((await g(`/api/time/pessoas/${eu.id}`, { method: "PATCH", json: { ativa: false } })).status).toBe(422);
    for (let i = 0; i < 29; i++) expect((await g("/api/time/pessoas", { method: "POST", json: { nome: `Pessoa ${i}` } })).status).toBe(201);
    const trinta = await g("/api/time/pessoas", { method: "POST", json: { nome: "A trigésima primeira" } });
    expect(trinta.status).toBe(422);
  });

  it("começar com outro time guarda o antigo e invalida os links dele", async () => {
    const g = navegador();
    await g("/api/entrar", { method: "POST", json: { email: "marina@exemplo.com", senha: "senha-forte-1" } });
    const antiga = (await g("/api/time/pessoas")).corpo.find((p: any) => p.ativa && !p.ehGestor);
    const pessoaAntiga = navegador();
    await pessoaAntiga(antiga.link);

    const novo = await g("/api/times", { method: "POST", json: { nome: "Loja Shopping" } });
    expect(novo.status).toBe(201);
    expect((await g("/api/eu")).corpo.time.nome).toBe("Loja Shopping");
    const lista = (await g("/api/time/pessoas")).corpo;
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ ehGestor: true, nome: "Marina Souza" });
    expect((await g("/api/times")).corpo.map((t: any) => [t.nome, t.ativo])).toEqual([["Loja Shopping", true], ["Loja Centro", false]]);
    expect((await pessoaAntiga("/api/eu")).status).toBe(401);
    expect((await navegador()(antiga.link)).local).toBe("/#link-invalido");
  });
});
