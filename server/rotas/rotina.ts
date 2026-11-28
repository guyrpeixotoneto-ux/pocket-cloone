// Rotina: combinados (com dia, dono, horário e prova), o registro de cada dia
// e a foto de prova. A gestora combina e acompanha; cada pessoa marca só o que é dela.
import express, { type Express, type Request } from "express";
import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { arquivos, combinados, execucoes, pessoas } from "../../shared/schema.js";
import { combinadoEdicaoSchema, combinadoSchema, execucaoSchema, primeiroErro } from "../../shared/validacao.js";
import { agoraNoFuso, diaDaSemana, ehData, segundaDe, somarDias } from "../../shared/datas.js";
import { gradeDaSemana, estadoDoDia, podeRegistrar, type CombinadoDaGrade } from "../../shared/rotina.js";
import type { Db } from "../db.js";
import { contaDa, exigirGestor, exigirSessao } from "../sessao.js";
import { timeAtivo } from "./conta.js";

const TIPOS_DE_FOTO = ["image/jpeg", "image/png", "image/webp"];
const LIMITE_DA_FOTO = 2 * 1024 * 1024;

const desde = (c: typeof combinados.$inferSelect) => agoraNoFuso(c.criadoEm).data;
const paraGrade = (c: typeof combinados.$inferSelect): CombinadoDaGrade => ({ id: c.id, dias: c.dias, horario: c.horario, donoId: c.donoId, desde: desde(c) });
const publico = (c: typeof combinados.$inferSelect, donoNome?: string) => ({
  id: c.id, nome: c.nome, donoId: c.donoId, donoNome: donoNome ?? null, horario: c.horario, dias: c.dias, prova: c.prova, ativo: c.ativo, desde: desde(c),
});

/** A pessoa é do time ativo desta conta e está ativa? (o dono do combinado precisa ser) */
export async function pessoaDoTime(db: Db, contaId: number, timeId: number, pessoaId: number) {
  const [p] = await db.select().from(pessoas).where(and(eq(pessoas.id, pessoaId), eq(pessoas.contaId, contaId), eq(pessoas.timeId, timeId), eq(pessoas.ativa, true))).limit(1);
  return p ?? null;
}

async function combinadoDaConta(db: Db, contaId: number, timeId: number, idBruto: unknown) {
  const id = Number(idBruto);
  if (!Number.isInteger(id) || id <= 0) return null;
  const [c] = await db.select().from(combinados).where(and(eq(combinados.id, id), eq(combinados.contaId, contaId), eq(combinados.timeId, timeId))).limit(1);
  return c ?? null;
}

/** Quem marca: a gestora marca qualquer combinado do time; a pessoa, só os dela. */
function podeMarcar(req: Request, c: typeof combinados.$inferSelect) {
  return req.sessao!.tipo === "gestor" || c.donoId === req.sessao!.pessoaId;
}

export function registrarRotasDaRotina(app: Express, db: Db) {
  // ---------- combinados (só a gestora) ----------
  app.get("/api/combinados", exigirGestor, async (req, res) => {
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json([]);
    const lista = await db.select({ c: combinados, donoNome: pessoas.nome }).from(combinados)
      .innerJoin(pessoas, and(eq(pessoas.id, combinados.donoId), eq(pessoas.contaId, combinados.contaId)))
      .where(and(eq(combinados.contaId, contaId), eq(combinados.timeId, t.id))).orderBy(asc(combinados.horario));
    res.json(lista.map((l) => publico(l.c, l.donoNome)));
  });

  app.post("/api/combinados", exigirGestor, async (req, res) => {
    const v = combinadoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.status(409).json({ message: "Crie um time antes." });
    const dono = await pessoaDoTime(db, contaId, t.id, v.data.donoId);
    if (!dono) return void res.status(400).json({ message: "O dono precisa ser alguém do time." });
    const [c] = await db.insert(combinados).values({ contaId, timeId: t.id, ...v.data }).returning();
    res.status(201).json(publico(c, dono.nome));
  });

  app.patch("/api/combinados/:id", exigirGestor, async (req, res) => {
    const v = combinadoEdicaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    const c = t ? await combinadoDaConta(db, contaId, t.id, req.params.id) : null;
    if (!t || !c) return void res.status(404).json({ message: "Combinado não encontrado" });
    if (v.data.donoId && !(await pessoaDoTime(db, contaId, t.id, v.data.donoId))) return void res.status(400).json({ message: "O dono precisa ser alguém do time." });
    const [atual] = await db.update(combinados).set(v.data).where(and(eq(combinados.id, c.id), eq(combinados.contaId, contaId))).returning();
    res.json(publico(atual));
  });

  // ---------- a semana (gestora) e o dia (todos) ----------
  app.get("/api/rotina/semana", exigirGestor, async (req, res) => {
    const contaId = contaDa(req);
    const agora = agoraNoFuso();
    const pedida = String(req.query.segunda ?? "");
    const segunda = ehData(pedida) ? segundaDe(pedida) : segundaDe(agora.data);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json({ segunda, dias: [], linhas: [], aderencia: null, hoje: agora.data });
    const lista = await db.select({ c: combinados, donoNome: pessoas.nome }).from(combinados)
      .innerJoin(pessoas, and(eq(pessoas.id, combinados.donoId), eq(pessoas.contaId, combinados.contaId)))
      .where(and(eq(combinados.contaId, contaId), eq(combinados.timeId, t.id), eq(combinados.ativo, true))).orderBy(asc(combinados.horario));
    const ids = lista.map((l) => l.c.id);
    const execs = ids.length
      ? await db.select().from(execucoes).where(and(eq(execucoes.contaId, contaId), inArray(execucoes.combinadoId, ids), gte(execucoes.dia, segunda), lte(execucoes.dia, somarDias(segunda, 6))))
      : [];
    const g = gradeDaSemana(lista.map((l) => paraGrade(l.c)), execs, segunda, agora);
    res.json({
      segunda, hoje: agora.data, dias: g.dias, aderencia: g.aderencia,
      linhas: g.linhas.map((l, i) => ({
        ...l, combinado: publico(lista[i].c, lista[i].donoNome),
        provas: Object.fromEntries(execs.filter((e) => e.combinadoId === l.combinadoId && e.arquivoId).map((e) => [e.dia, `/api/arquivos/${e.arquivoId}`])),
      })),
    });
  });

  /** O dia de hoje: a pessoa vê os dela; a gestora vê os do time. */
  app.get("/api/rotina/hoje", exigirSessao, async (req, res) => {
    const contaId = contaDa(req);
    const agora = agoraNoFuso();
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json({ hoje: agora.data, itens: [] });
    const filtros = [eq(combinados.contaId, contaId), eq(combinados.timeId, t.id), eq(combinados.ativo, true)];
    if (req.sessao!.tipo === "pessoa") filtros.push(eq(combinados.donoId, req.sessao!.pessoaId!));
    const lista = await db.select({ c: combinados, donoNome: pessoas.nome }).from(combinados)
      .innerJoin(pessoas, and(eq(pessoas.id, combinados.donoId), eq(pessoas.contaId, combinados.contaId)))
      .where(and(...filtros)).orderBy(asc(combinados.horario));
    const deHoje = lista.filter((l) => l.c.dias.includes(diaDaSemana(agora.data)) && desde(l.c) <= agora.data);
    const execs = deHoje.length ? await db.select().from(execucoes).where(and(eq(execucoes.contaId, contaId), eq(execucoes.dia, agora.data), inArray(execucoes.combinadoId, deHoje.map((l) => l.c.id)))) : [];
    res.json({
      hoje: agora.data,
      itens: deHoje.map((l) => {
        const e = execs.find((x) => x.combinadoId === l.c.id);
        return { ...publico(l.c, l.donoNome), estado: estadoDoDia(paraGrade(l.c), agora.data, e, agora), prova: l.c.prova, fotoUrl: e?.arquivoId ? `/api/arquivos/${e.arquivoId}` : null };
      }),
    });
  });

  // ---------- registrar ----------
  app.put("/api/execucoes", exigirSessao, async (req, res) => {
    const v = execucaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const agora = agoraNoFuso();
    const t = await timeAtivo(db, contaId);
    const c = t ? await combinadoDaConta(db, contaId, t.id, v.data.combinadoId) : null;
    // Combinado de outra conta, de outra pessoa ou desativado: não existe para quem pede.
    if (!c || !c.ativo || !podeMarcar(req, c)) return void res.status(404).json({ message: "Combinado não encontrado" });
    const pode = podeRegistrar(paraGrade(c), v.data.dia, agora.data);
    if (!pode.ok) return void res.status(422).json({ message: pode.motivo });
    // "Não feito" é registro da gestora. A pessoa só marca o que fez (e pode desmarcar).
    if (!v.data.feito && req.sessao!.tipo !== "gestor") return void res.status(403).json({ message: "Só quem lidera registra o que não foi feito." });
    if (v.data.feito && c.prova === "foto" && !v.data.arquivoId) return void res.status(422).json({ message: "Este combinado pede uma foto como prova." });
    if (v.data.arquivoId) {
      const filtros = [eq(arquivos.id, v.data.arquivoId), eq(arquivos.contaId, contaId)];
      if (req.sessao!.tipo === "pessoa") filtros.push(eq(arquivos.enviadoPor, req.sessao!.pessoaId!));
      const [a] = await db.select({ id: arquivos.id }).from(arquivos).where(and(...filtros)).limit(1);
      if (!a) return void res.status(400).json({ message: "Foto não encontrada. Envie de novo." });
    }
    const valores = { feito: v.data.feito, arquivoId: v.data.arquivoId ?? null, observacao: v.data.observacao ?? null, marcadoPor: req.sessao!.pessoaId, marcadoEm: new Date() };
    await db.insert(execucoes).values({ contaId, combinadoId: c.id, dia: v.data.dia, ...valores })
      .onConflictDoUpdate({ target: [execucoes.combinadoId, execucoes.dia], set: valores });
    res.status(204).end();
  });

  /** Desmarcar (tocou sem querer). A pessoa desfaz só o de hoje e só o dela. */
  app.delete("/api/execucoes", exigirSessao, async (req, res) => {
    const contaId = contaDa(req);
    const agora = agoraNoFuso();
    const dia = String(req.query.dia ?? "");
    const t = await timeAtivo(db, contaId);
    const c = t ? await combinadoDaConta(db, contaId, t.id, req.query.combinadoId) : null;
    if (!c || !ehData(dia) || !podeMarcar(req, c)) return void res.status(404).json({ message: "Registro não encontrado" });
    if (req.sessao!.tipo === "pessoa" && dia !== agora.data) return void res.status(403).json({ message: "Só dá para desfazer o registro de hoje." });
    await db.delete(execucoes).where(and(eq(execucoes.contaId, contaId), eq(execucoes.combinadoId, c.id), eq(execucoes.dia, dia)));
    res.status(204).end();
  });

  // ---------- foto de prova ----------
  app.post("/api/arquivos", exigirSessao, express.raw({ type: TIPOS_DE_FOTO, limit: LIMITE_DA_FOTO }), async (req, res) => {
    const tipo = String(req.headers["content-type"] ?? "").split(";")[0];
    if (!TIPOS_DE_FOTO.includes(tipo) || !Buffer.isBuffer(req.body) || req.body.length === 0) return void res.status(400).json({ message: "Envie uma foto (JPG, PNG ou WebP)." });
    const [a] = await db.insert(arquivos).values({ contaId: contaDa(req), enviadoPor: req.sessao!.pessoaId, tipo, bytes: req.body }).returning({ id: arquivos.id });
    res.status(201).json({ id: a.id, url: `/api/arquivos/${a.id}` });
  });

  app.get("/api/arquivos/:id", exigirSessao, async (req, res) => {
    const id = Number(req.params.id);
    const filtros = [eq(arquivos.id, Number.isInteger(id) ? id : 0), eq(arquivos.contaId, contaDa(req))];
    // A pessoa do time vê só as fotos que ela mesma mandou.
    if (req.sessao!.tipo === "pessoa") filtros.push(eq(arquivos.enviadoPor, req.sessao!.pessoaId!));
    const [a] = await db.select().from(arquivos).where(and(...filtros)).limit(1);
    if (!a) return void res.status(404).json({ message: "Foto não encontrada" });
    res.set({ "Content-Type": a.tipo, "Cache-Control": "private, max-age=86400" }).send(a.bytes);
  });
}
