// Ações contra um Postgres de verdade (TEST_DATABASE_URL, banco DESCARTÁVEL).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { URL_DO_TESTE, navegador as nav0, subirServidor } from "./helpers/servidor";
import { agoraNoFuso, somarDias } from "../shared/datas";

const descrever = URL_DO_TESTE ? describe : describe.skip;
let base = "";
let fechar: () => Promise<void> = async () => {};
const navegador = () => nav0(() => base);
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

const hoje = () => agoraNoFuso().data;
const acao = (donoId: number, extra: Record<string, unknown> = {}) => ({
  titulo: "Trocar o fornecedor de embalagem", donoId, prazo: somarDias(hoje(), 5), provaCombinada: "Contrato novo assinado", origem: "reuniao", ...extra,
});

descrever("ações", () => {
  beforeAll(async () => {
    const s = await subirServidor();
    base = s.base;
    fechar = s.fechar;
  });
  afterAll(() => fechar());

  it("a gestora abre com dono, prazo e prova combinada", async () => {
    const { g, pessoas } = await gestoraComTime("abre@exemplo.com", ["Júlia"]);
    const r = await g("/api/acoes", { method: "POST", json: acao(pessoas[0].id, { origem: "carta", origemRef: "carta:acoes-01" }) });
    expect(r.status).toBe(201);
    expect(r.corpo).toMatchObject({ donoNome: "Júlia", status: "a_fazer", situacao: "no_prazo", origemRef: "carta:acoes-01" });
    expect((await g("/api/acoes", { method: "POST", json: acao(pessoas[0].id, { provaCombinada: "" }) })).corpo.message).toMatch(/como vamos saber/);
    expect((await g("/api/acoes", { method: "POST", json: acao(pessoas[0].id, { origem: "palpite" }) })).status).toBe(400);
    expect((await pessoas[0].nav("/api/acoes", { method: "POST", json: acao(pessoas[0].id) })).status).toBe(403);
  });

  it("sem prova, a ação não fica feita", async () => {
    const { g, pessoas } = await gestoraComTime("prova@exemplo.com", ["Rafael"]);
    const a = (await g("/api/acoes", { method: "POST", json: acao(pessoas[0].id) })).corpo;
    const sem = await pessoas[0].nav(`/api/acoes/${a.id}/concluir`, { method: "POST", json: { provaRegistrada: "ok" } });
    expect(sem.status).toBe(422);
    expect(sem.corpo.message).toContain("Contrato novo assinado");
    const com = await pessoas[0].nav(`/api/acoes/${a.id}/concluir`, { method: "POST", json: { provaRegistrada: "Assinado em 25/11 com a Embalagens Sul" } });
    expect(com.corpo).toMatchObject({ status: "feita", situacao: "feita" });
    expect((await pessoas[0].nav(`/api/acoes/${a.id}/concluir`, { method: "POST", json: { provaRegistrada: "de novo, de novo" } })).status).toBe(422);
  });

  it("a gestora reabre quando a prova não confere; o dono não reabre", async () => {
    const { g, pessoas } = await gestoraComTime("reabre@exemplo.com", ["Ana"]);
    const a = (await g("/api/acoes", { method: "POST", json: acao(pessoas[0].id) })).corpo;
    await pessoas[0].nav(`/api/acoes/${a.id}/concluir`, { method: "POST", json: { provaRegistrada: "Falei com o fornecedor" } });
    expect((await pessoas[0].nav(`/api/acoes/${a.id}/reabrir`, { method: "POST", json: { motivo: "teste" } })).status).toBe(403);
    const r = await g(`/api/acoes/${a.id}/reabrir`, { method: "POST", json: { motivo: "Falar não é assinar o contrato" } });
    expect(r.corpo).toMatchObject({ status: "fazendo", motivoDaReabertura: "Falar não é assinar o contrato" });
  });

  it("cada pessoa vê e mexe só nas dela; o dono só começa e conclui", async () => {
    const { g, pessoas } = await gestoraComTime("dono@exemplo.com", ["Júlia", "Pedro"]);
    const [julia, pedro] = pessoas;
    const daJulia = (await g("/api/acoes", { method: "POST", json: acao(julia.id) })).corpo;
    await g("/api/acoes", { method: "POST", json: acao(pedro.id, { titulo: "Conferir o pedido de farinha" }) });
    expect((await julia.nav("/api/acoes")).corpo.map((a: any) => a.id)).toEqual([daJulia.id]);
    expect((await g("/api/acoes")).corpo).toHaveLength(2);
    expect((await pedro.nav(`/api/acoes/${daJulia.id}/concluir`, { method: "POST", json: { provaRegistrada: "Feito por mim" } })).status).toBe(404);
    expect((await pedro.nav(`/api/acoes/${daJulia.id}`, { method: "PATCH", json: { status: "fazendo" } })).status).toBe(404);
    expect((await julia.nav(`/api/acoes/${daJulia.id}`, { method: "PATCH", json: { prazo: somarDias(hoje(), 60) } })).status).toBe(403);
    expect((await julia.nav(`/api/acoes/${daJulia.id}`, { method: "PATCH", json: { status: "fazendo" } })).corpo.status).toBe("fazendo");
  });

  it("isola as contas e não aceita foto de outra pessoa como prova", async () => {
    const a = await gestoraComTime("isola-a@exemplo.com", ["Carla", "Bruno"]);
    const b = await gestoraComTime("isola-b@exemplo.com", []);
    expect((await b.g("/api/acoes", { method: "POST", json: acao(a.pessoas[0].id) })).status).toBe(400);
    const acaoA = (await a.g("/api/acoes", { method: "POST", json: acao(a.pessoas[0].id) })).corpo;
    expect((await b.g("/api/acoes")).corpo).toEqual([]);
    expect((await b.g(`/api/acoes/${acaoA.id}`, { method: "PATCH", json: { titulo: "Roubada aqui" } })).status).toBe(404);
    expect((await b.g(`/api/acoes/${acaoA.id}/concluir`, { method: "POST", json: { provaRegistrada: "Feito por outra conta" } })).status).toBe(404);
    // Bruno manda uma foto; Carla não pode usar a foto do Bruno.
    const fotoBruno = (await a.pessoas[1].nav("/api/arquivos", { method: "POST", body: PNG, headers: { "content-type": "image/png" } })).corpo;
    expect((await a.pessoas[0].nav(`/api/acoes/${acaoA.id}/concluir`, { method: "POST", json: { arquivoId: fotoBruno.id } })).status).toBe(400);
    const fotoCarla = (await a.pessoas[0].nav("/api/arquivos", { method: "POST", body: PNG, headers: { "content-type": "image/png" } })).corpo;
    const feita = await a.pessoas[0].nav(`/api/acoes/${acaoA.id}/concluir`, { method: "POST", json: { arquivoId: fotoCarla.id } });
    expect(feita.corpo).toMatchObject({ status: "feita", fotoUrl: fotoCarla.url });
  });

  it("mostra o que pede atenção: vencida, vence hoje ou amanhã", async () => {
    const { g, pessoas } = await gestoraComTime("atencao@exemplo.com", ["Júlia"]);
    const d = pessoas[0].id;
    await g("/api/acoes", { method: "POST", json: acao(d, { titulo: "Ação que já venceu", prazo: somarDias(hoje(), -2) }) });
    await g("/api/acoes", { method: "POST", json: acao(d, { titulo: "Ação que vence hoje", prazo: hoje() }) });
    await g("/api/acoes", { method: "POST", json: acao(d, { titulo: "Ação com folga", prazo: somarDias(hoje(), 20) }) });
    const atencao = (await g("/api/acoes?filtro=atencao")).corpo;
    expect(atencao.map((a: any) => a.situacao)).toEqual(["vencida", "vence_hoje"]);
  });
});
