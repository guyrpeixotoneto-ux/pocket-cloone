// Rotina contra um Postgres de verdade (TEST_DATABASE_URL, banco DESCARTÁVEL).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { URL_DO_TESTE, navegador as nav0, subirServidor } from "./helpers/servidor";
import { agoraNoFuso, segundaDe, somarDias } from "../shared/datas";
import type { Db } from "../server/db";

const descrever = URL_DO_TESTE ? describe : describe.skip;
let base = "";
let db: Db;
let fechar: () => Promise<void> = async () => {};
const navegador = () => nav0(() => base);
const TODOS_OS_DIAS = [1, 2, 3, 4, 5, 6, 7];
// Um PNG de 1x1, só para ter bytes de imagem de verdade.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function gestoraComTime(email: string, nomes: string[]) {
  const g = navegador();
  await g("/api/conta", { method: "POST", json: { nome: "Marina Souza", email, senha: "senha-forte-1", nomeDoTime: "Loja Centro" } });
  const pessoas: { id: number; nav: ReturnType<typeof navegador> }[] = [];
  for (const nome of nomes) {
    const p = (await g("/api/time/pessoas", { method: "POST", json: { nome } })).corpo;
    const nav = navegador();
    await nav(p.link);
    pessoas.push({ id: p.id, nav });
  }
  return { g, pessoas };
}

const combinado = (donoId: number, extra: Record<string, unknown> = {}) => ({ nome: "Abrir o caixa e conferir o troco", donoId, horario: "23:59", dias: TODOS_OS_DIAS, prova: "toque", ...extra });

descrever("rotina", () => {
  beforeAll(async () => {
    const s = await subirServidor();
    base = s.base;
    db = s.db;
    fechar = s.fechar;
  });
  afterAll(() => fechar());

  it("a gestora combina com dia, dono, horário e prova", async () => {
    const { g, pessoas } = await gestoraComTime("combina@exemplo.com", ["Júlia"]);
    const c = await g("/api/combinados", { method: "POST", json: combinado(pessoas[0].id, { dias: [5, 1, 1] }) });
    expect(c.status).toBe(201);
    expect(c.corpo).toMatchObject({ donoNome: "Júlia", dias: [1, 5], prova: "toque", ativo: true });
    expect((await g("/api/combinados", { method: "POST", json: combinado(pessoas[0].id, { horario: "25:00" }) })).corpo.message).toMatch(/07:30/);
    expect((await g("/api/combinados", { method: "POST", json: combinado(pessoas[0].id, { dias: [] }) })).status).toBe(400);
    // A pessoa do time não cria combinado.
    expect((await pessoas[0].nav("/api/combinados", { method: "POST", json: combinado(pessoas[0].id) })).status).toBe(403);
  });

  it("o dono precisa ser do time, e ninguém mexe no combinado de outra conta", async () => {
    const a = await gestoraComTime("conta-a@exemplo.com", ["Rafael"]);
    const b = await gestoraComTime("conta-b@exemplo.com", ["Bruno"]);
    // B tenta pôr como dono uma pessoa de A.
    expect((await b.g("/api/combinados", { method: "POST", json: combinado(a.pessoas[0].id) })).status).toBe(400);
    const c = (await a.g("/api/combinados", { method: "POST", json: combinado(a.pessoas[0].id) })).corpo;
    expect((await b.g(`/api/combinados/${c.id}`, { method: "PATCH", json: { nome: "Roubado" } })).status).toBe(404);
    expect((await b.g("/api/combinados")).corpo).toEqual([]);
    const hoje = agoraNoFuso().data;
    expect((await b.g("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true } })).status).toBe(404);
    expect((await b.pessoas[0].nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true } })).status).toBe(404);
  });

  it("cada pessoa marca só o que é dela, e só hoje ou antes", async () => {
    const { g, pessoas } = await gestoraComTime("marca@exemplo.com", ["Júlia", "Ana"]);
    const [julia, ana] = pessoas;
    const c = (await g("/api/combinados", { method: "POST", json: combinado(julia.id) })).corpo;
    const hoje = agoraNoFuso().data;
    expect((await ana.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true } })).status).toBe(404);
    expect((await julia.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: somarDias(hoje, 1), feito: true } })).status).toBe(422);
    expect((await julia.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true } })).status).toBe(204);

    const daJulia = (await julia.nav("/api/rotina/hoje")).corpo.itens;
    expect(daJulia).toHaveLength(1);
    expect(daJulia[0]).toMatchObject({ id: c.id, estado: "feito" });
    expect((await ana.nav("/api/rotina/hoje")).corpo.itens).toEqual([]);
    // A pessoa não registra "não feito"; isso é da gestora.
    expect((await julia.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: false } })).status).toBe(403);
    // Desfazer o de hoje pode.
    expect((await julia.nav(`/api/execucoes?combinadoId=${c.id}&dia=${hoje}`, { method: "DELETE" })).status).toBe(204);
    expect((await julia.nav("/api/rotina/hoje")).corpo.itens[0].estado).not.toBe("feito");
  });

  it("combinado com foto só fica feito com a foto, e a foto é privada", async () => {
    const { g, pessoas } = await gestoraComTime("foto@exemplo.com", ["Júlia", "Ana"]);
    const [julia, ana] = pessoas;
    const c = (await g("/api/combinados", { method: "POST", json: combinado(julia.id, { nome: "Fechamento de caixa com foto", prova: "foto" }) })).corpo;
    const hoje = agoraNoFuso().data;
    expect((await julia.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true } })).corpo.message).toMatch(/foto/);
    expect((await julia.nav("/api/arquivos", { method: "POST", body: "texto", headers: { "content-type": "text/plain" } })).status).toBe(400);
    const foto = await julia.nav("/api/arquivos", { method: "POST", body: PNG, headers: { "content-type": "image/png" } });
    expect(foto.status).toBe(201);
    // Ana não usa a foto da Júlia como prova, nem a vê.
    expect((await ana.nav(foto.corpo.url)).status).toBe(404);
    expect((await julia.nav("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: hoje, feito: true, arquivoId: foto.corpo.id } })).status).toBe(204);
    // A gestora vê; outra conta não.
    expect((await g(foto.corpo.url)).status).toBe(200);
    const outra = await gestoraComTime("foto-outra@exemplo.com", []);
    expect((await outra.g(foto.corpo.url)).status).toBe(404);
  });

  it("a semana mostra feito, falta e aderência; o que é anterior ao combinado não conta", async () => {
    const { g, pessoas } = await gestoraComTime("semana@exemplo.com", ["Pedro"]);
    const c = (await g("/api/combinados", { method: "POST", json: combinado(pessoas[0].id, { horario: "00:00" }) })).corpo;
    const hoje = agoraNoFuso().data;
    let s = (await g(`/api/rotina/semana?segunda=${segundaDe(hoje)}`)).corpo;
    const iHoje = s.dias.indexOf(hoje);
    // Criado hoje: os dias anteriores da semana não são devidos.
    expect(s.linhas[0].estados.slice(0, iHoje).every((e: string) => e === "nao_se_aplica")).toBe(true);

    // Envelhece o combinado em 2 dias: anteontem e ontem passam a ser devidos.
    await db.execute(sql`update combinados set criado_em = now() - interval '2 days' where id = ${c.id}`);
    const ontem = somarDias(hoje, -1);
    await g("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: ontem, feito: true } });
    await g("/api/execucoes", { method: "PUT", json: { combinadoId: c.id, dia: somarDias(hoje, -2), feito: false } });
    s = (await g(`/api/rotina/semana?segunda=${segundaDe(ontem)}`)).corpo;
    const linha = s.linhas[0];
    expect(linha.estados[s.dias.indexOf(ontem)]).toBe("feito");
    expect(linha.faltas).toBeGreaterThanOrEqual(1);
    expect(s.aderencia).toBeGreaterThan(0);
    expect(s.aderencia).toBeLessThan(100);
    // Desativado, sai da semana e de hoje.
    await g(`/api/combinados/${c.id}`, { method: "PATCH", json: { ativo: false } });
    expect((await g("/api/rotina/semana")).corpo.linhas).toEqual([]);
    expect((await g("/api/rotina/hoje")).corpo.itens).toEqual([]);
  });
});
