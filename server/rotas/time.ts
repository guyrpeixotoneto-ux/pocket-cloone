// O time da gestora: pessoas, link pessoal e troca de time.
// Toda consulta filtra por conta_id (da sessão) e pelo time ativo.
import type { Express } from "express";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { pessoas, sessoes, times } from "../../shared/schema.js";
import { novoTimeSchema, pessoaEdicaoSchema, pessoaSchema, primeiroErro } from "../../shared/validacao.js";
import type { Db } from "../db.js";
import { contaDa, exigirGestor, novoToken } from "../sessao.js";
import { gestorDoTime, timeAtivo } from "./conta.js";

export const LIMITE_DO_TIME = 30;

const publica = (p: typeof pessoas.$inferSelect) => ({
  id: p.id, nome: p.nome, funcao: p.funcao, whatsapp: p.whatsapp, ehGestor: p.ehGestor, ativa: p.ativa,
  // O link só existe para quem não é a gestora: ela entra com e-mail e senha.
  link: p.ehGestor ? null : `/e/${p.linkToken}`,
});

export function registrarRotasDoTime(app: Express, db: Db) {
  app.get("/api/time/pessoas", exigirGestor, async (req, res) => {
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json([]);
    const lista = await db.select().from(pessoas).where(and(eq(pessoas.contaId, contaId), eq(pessoas.timeId, t.id))).orderBy(desc(pessoas.ehGestor), desc(pessoas.ativa), asc(pessoas.nome));
    res.json(lista.map(publica));
  });

  app.post("/api/time/pessoas", exigirGestor, async (req, res) => {
    const v = pessoaSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.status(409).json({ message: "Crie um time antes de adicionar pessoas." });
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(pessoas).where(and(eq(pessoas.contaId, contaId), eq(pessoas.timeId, t.id), eq(pessoas.ativa, true)));
    if (n >= LIMITE_DO_TIME) return void res.status(422).json({ message: `O time já tem ${LIMITE_DO_TIME} pessoas, o limite da assinatura.` });
    const [p] = await db.insert(pessoas).values({ contaId, timeId: t.id, nome: v.data.nome, funcao: v.data.funcao, whatsapp: v.data.whatsapp, linkToken: novoToken() }).returning();
    res.status(201).json(publica(p));
  });

  app.patch("/api/time/pessoas/:id", exigirGestor, async (req, res) => {
    const v = pessoaEdicaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const p = await pessoaDaConta(db, contaDa(req), req.params.id as string);
    if (!p) return void res.status(404).json({ message: "Pessoa não encontrada" });
    if (p.ehGestor && v.data.ativa === false) return void res.status(422).json({ message: "Você não pode se tirar do próprio time." });
    const [atual] = await db.update(pessoas).set(v.data).where(and(eq(pessoas.id, p.id), eq(pessoas.contaId, p.contaId))).returning();
    // Quem saiu do time perde o acesso na hora.
    if (v.data.ativa === false) await db.delete(sessoes).where(and(eq(sessoes.pessoaId, p.id), eq(sessoes.contaId, p.contaId)));
    res.json(publica(atual));
  });

  /** Gera outro link e derruba o antigo (celular perdido, link encaminhado por engano). */
  app.post("/api/time/pessoas/:id/novo-link", exigirGestor, async (req, res) => {
    const p = await pessoaDaConta(db, contaDa(req), req.params.id as string);
    if (!p || p.ehGestor) return void res.status(404).json({ message: "Pessoa não encontrada" });
    const [atual] = await db.update(pessoas).set({ linkToken: novoToken() }).where(and(eq(pessoas.id, p.id), eq(pessoas.contaId, p.contaId))).returning();
    await db.delete(sessoes).where(and(eq(sessoes.pessoaId, p.id), eq(sessoes.contaId, p.contaId)));
    res.json(publica(atual));
  });

  app.get("/api/times", exigirGestor, async (req, res) => {
    const lista = await db.select().from(times).where(eq(times.contaId, contaDa(req))).orderBy(desc(times.criadoEm));
    res.json(lista.map((t) => ({ id: t.id, nome: t.nome, ativo: t.ativo, cicloInicio: t.cicloInicio })));
  });

  /** Mudou de emprego ou de equipe: novo time, e o anterior fica guardado (inativo). */
  app.post("/api/times", exigirGestor, async (req, res) => {
    const v = novoTimeSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const antigo = await timeAtivo(db, contaId);
    const gestora = antigo ? await gestorDoTime(db, contaId, antigo.id) : null;
    const novo = await db.transaction(async (tx) => {
      await tx.update(times).set({ ativo: false }).where(eq(times.contaId, contaId));
      const [t] = await tx.insert(times).values({ contaId, nome: v.data.nome, cicloInicio: new Date().toISOString().slice(0, 10) }).returning();
      await tx.insert(pessoas).values({ contaId, timeId: t.id, nome: gestora?.nome ?? "Gestão", funcao: gestora?.funcao, whatsapp: gestora?.whatsapp, linkToken: novoToken(), ehGestor: true });
      // O time antigo não tem mais quem entre pelo link.
      if (antigo) await tx.delete(sessoes).where(and(eq(sessoes.contaId, contaId), ne(sessoes.tipo, "gestor")));
      return t;
    });
    res.status(201).json({ id: novo.id, nome: novo.nome, ativo: true, cicloInicio: novo.cicloInicio });
  });
}

/** Pessoa do time ativo desta conta. De outra conta ou de outro time: null (a rota responde 404). */
async function pessoaDaConta(db: Db, contaId: number, idBruto: string) {
  const id = Number(idBruto);
  if (!Number.isInteger(id) || id <= 0) return null;
  const t = await timeAtivo(db, contaId);
  if (!t) return null;
  const [p] = await db.select().from(pessoas).where(and(eq(pessoas.id, id), eq(pessoas.contaId, contaId), eq(pessoas.timeId, t.id))).limit(1);
  return p ?? null;
}
