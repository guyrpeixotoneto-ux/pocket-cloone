// Diagnóstico contra um Postgres de verdade (TEST_DATABASE_URL, banco DESCARTÁVEL).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { URL_DO_TESTE, navegador as nav0, subirServidor } from "./helpers/servidor";
import afirmacoes from "../shared/conteudo/afirmacoes.json";

const descrever = URL_DO_TESTE ? describe : describe.skip;
let base = "";
let fechar: () => Promise<void> = async () => {};
const navegador = () => nav0(() => base);
type Nav = ReturnType<typeof navegador>;

/** Responde as 63 com uma nota por engrenagem (as outras ficam com 3) e conclui. */
async function responderTudo(nav: Nav, notaPor: Record<string, number> = {}, concluir = true) {
  const d = (await nav("/api/diagnosticos/meu", { method: "POST" })).corpo;
  for (const a of afirmacoes.afirmacoes) {
    const r = await nav(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: a.id, nota: notaPor[a.engrenagem] ?? 3 } });
    expect(r.status).toBe(204);
  }
  if (concluir) expect((await nav(`/api/diagnosticos/${d.id}/concluir`, { method: "POST" })).status).toBe(204);
  return d.id as number;
}

async function gestoraComTime(email: string, nomes: string[]) {
  const g = navegador();
  await g("/api/conta", { method: "POST", json: { nome: "Marina Souza", email, senha: "senha-forte-1", nomeDoTime: "Loja Centro" } });
  const pessoas: Nav[] = [];
  for (const nome of nomes) {
    const p = (await g("/api/time/pessoas", { method: "POST", json: { nome } })).corpo;
    const nav = navegador();
    await nav(p.link);
    pessoas.push(nav);
  }
  return { g, pessoas };
}

descrever("diagnóstico", () => {
  beforeAll(async () => {
    const s = await subirServidor();
    base = s.base;
    fechar = s.fechar;
  });
  afterAll(() => fechar());

  it("guarda cada resposta e retoma de onde parou", async () => {
    const { g } = await gestoraComTime("retoma@exemplo.com", []);
    const d = (await g("/api/diagnosticos/meu", { method: "POST" })).corpo;
    expect(d).toMatchObject({ visao: "gestor", total: 63, respostas: {} });
    await g(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 2 } });
    await g(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 4 } });
    const de_novo = (await g("/api/diagnosticos/meu", { method: "POST" })).corpo;
    expect(de_novo).toMatchObject({ id: d.id, respostas: { "rotina-1": 4 } });
  });

  it("recusa nota fora de 1 a 5, afirmação inventada e conclusão incompleta", async () => {
    const { g } = await gestoraComTime("recusa@exemplo.com", []);
    const d = (await g("/api/diagnosticos/meu", { method: "POST" })).corpo;
    expect((await g(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 6 } })).status).toBe(400);
    expect((await g(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-99", nota: 3 } })).status).toBe(400);
    const incompleto = await g(`/api/diagnosticos/${d.id}/concluir`, { method: "POST" });
    expect(incompleto).toMatchObject({ status: 422, corpo: { message: "Faltam 63 afirmações." } });
  });

  it("calcula a visão da gestora: percentual, faixa e foco", async () => {
    const { g } = await gestoraComTime("resultado@exemplo.com", []);
    await responderTudo(g, { rotina: 4, acoes: 1, meta: 5 });
    const r = (await g("/api/diagnosticos/resultado")).corpo;
    expect(r.gestor.resultado).toEqual({ rotina: 75, equipe: 50, cliente: 50, acoes: 0, padrao: 50, auditoria: 50, meta: 100 });
    expect(r.gestor).toMatchObject({ geral: 54, faixa: "Fundação", foco: "acoes" });
    expect(r.time).toMatchObject({ resultado: null, responderam: 0, minimo: 3 });
    // Concluído, um novo "meu" abre outro diagnóstico (o próximo ciclo), vazio.
    const novo = (await g("/api/diagnosticos/meu", { method: "POST" })).corpo;
    expect(novo.respostas).toEqual({});
  });

  it("a média do time só aparece com 3 respostas, e a gestora nunca vê a nota de ninguém", async () => {
    const { g, pessoas } = await gestoraComTime("time@exemplo.com", ["Júlia", "Rafael", "Ana"]);
    await responderTudo(g, { rotina: 4 });
    await responderTudo(pessoas[0], { rotina: 1 });
    await responderTudo(pessoas[1], { rotina: 2 });
    let r = (await g("/api/diagnosticos/resultado")).corpo;
    expect(r.time).toMatchObject({ resultado: null, responderam: 2 });
    expect(r.distancia).toBeNull();
    expect(JSON.stringify(r)).not.toMatch(/Júlia|Rafael/);

    await responderTudo(pessoas[2], { rotina: 3 });
    r = (await g("/api/diagnosticos/resultado")).corpo;
    expect(r.time.resultado.rotina).toBe(25); // média de 0, 25 e 50
    expect(r.distancia).toEqual({ engrenagem: "rotina", diferenca: 50 });

    const quem = (await g("/api/diagnosticos/quem-respondeu")).corpo;
    expect(quem.every((p: any) => p.respondeu === true)).toBe(true);
    expect(Object.keys(quem[0]).sort()).toEqual(["ehGestor", "id", "nome", "respondeu"]);
  });

  it("ninguém mexe no diagnóstico de outra pessoa ou de outra conta", async () => {
    const { g, pessoas } = await gestoraComTime("dono@exemplo.com", ["Júlia"]);
    const daJulia = await responderTudo(pessoas[0], {}, false);
    // A gestora não responde pela Júlia.
    expect((await g(`/api/diagnosticos/${daJulia}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 5 } })).status).toBe(404);
    expect((await g(`/api/diagnosticos/${daJulia}/concluir`, { method: "POST" })).status).toBe(404);
    // Outra conta também não.
    const { g: outra } = await gestoraComTime("outra@exemplo.com", []);
    expect((await outra(`/api/diagnosticos/${daJulia}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 5 } })).status).toBe(404);
    // A pessoa do time não vê o resultado consolidado.
    expect((await pessoas[0]("/api/diagnosticos/resultado")).status).toBe(403);
    expect((await pessoas[0]("/api/diagnosticos/quem-respondeu")).status).toBe(403);
    // E a Júlia ainda conclui o dela normalmente.
    expect((await pessoas[0](`/api/diagnosticos/${daJulia}/concluir`, { method: "POST" })).status).toBe(204);
  });

  it("a situação diz se a pessoa já respondeu ou parou no meio", async () => {
    const { pessoas } = await gestoraComTime("situacao@exemplo.com", ["Carla"]);
    const carla = pessoas[0];
    expect((await carla("/api/diagnosticos/situacao")).corpo).toEqual({ ultimoConcluidoEm: null, respondidasEmAndamento: 0 });
    const d = (await carla("/api/diagnosticos/meu", { method: "POST" })).corpo;
    await carla(`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "meta-2", nota: 4 } });
    expect((await carla("/api/diagnosticos/situacao")).corpo).toEqual({ ultimoConcluidoEm: null, respondidasEmAndamento: 1 });
    await responderTudo(carla);
    expect((await carla("/api/diagnosticos/situacao")).corpo.ultimoConcluidoEm).toEqual(expect.any(String));
  });

  it("quem saiu do time não responde mais", async () => {
    const { g, pessoas } = await gestoraComTime("saiu@exemplo.com", ["Bruno"]);
    const d = (await pessoas[0]("/api/diagnosticos/meu", { method: "POST" })).corpo;
    const lista = (await g("/api/time/pessoas")).corpo;
    await g(`/api/time/pessoas/${lista.find((p: any) => p.nome === "Bruno").id}`, { method: "PATCH", json: { ativa: false } });
    expect((await pessoas[0](`/api/diagnosticos/${d.id}/respostas`, { method: "PUT", json: { afirmacaoId: "rotina-1", nota: 5 } })).status).toBe(401);
  });
});
