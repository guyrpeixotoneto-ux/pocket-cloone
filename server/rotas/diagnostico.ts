// Diagnóstico da Excelência: a gestora e cada pessoa do time respondem as 63
// afirmações. Cada uma responde o SEU diagnóstico; a gestora vê a própria visão
// e a média do time, nunca a resposta individual de ninguém.
import type { Express, Request } from "express";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { diagnosticos, pessoas, respostas } from "../../shared/schema.js";
import afirmacoesJson from "../../shared/conteudo/afirmacoes.json" with { type: "json" };
import {
  MINIMO_PARA_MEDIA_DO_TIME, completo, faixaDe, geral, maiorDistancia, maisFraca, mediaDoTime, resultadoDoDiagnostico,
  type ChaveEngrenagem, type Resultado,
} from "../../shared/motor.js";
import { primeiroErro } from "../../shared/validacao.js";
import type { Db } from "../db.js";
import { contaDa, exigirGestor, exigirSessao } from "../sessao.js";
import { gestorDoTime, timeAtivo } from "./conta.js";

const AFIRMACOES = new Map(afirmacoesJson.afirmacoes.map((a) => [a.id, a.engrenagem as ChaveEngrenagem]));
const TOTAL = AFIRMACOES.size;
const respostaSchema = z.object({ afirmacaoId: z.string().refine((id) => AFIRMACOES.has(id), "Afirmação desconhecida"), nota: z.number().int().min(1, "A nota vai de 1 a 5").max(5, "A nota vai de 1 a 5") });

/** Quem está respondendo: a gestora (registro dela no time ativo) ou a pessoa do link. */
async function quemResponde(db: Db, req: Request) {
  const contaId = contaDa(req);
  const t = await timeAtivo(db, contaId);
  if (!t) return null;
  if (req.sessao!.tipo === "gestor") {
    const g = await gestorDoTime(db, contaId, t.id);
    return g ? { contaId, timeId: t.id, pessoaId: g.id, visao: "gestor" as const } : null;
  }
  const [p] = await db.select().from(pessoas).where(and(eq(pessoas.id, req.sessao!.pessoaId!), eq(pessoas.contaId, contaId), eq(pessoas.timeId, t.id), eq(pessoas.ativa, true))).limit(1);
  return p ? { contaId, timeId: t.id, pessoaId: p.id, visao: "time" as const } : null;
}

/** O diagnóstico em aberto de quem pergunta. De outra pessoa ou de outra conta: null (404). */
async function meuDiagnostico(db: Db, req: Request, idBruto: string) {
  const q = await quemResponde(db, req);
  const id = Number(idBruto);
  if (!q || !Number.isInteger(id) || id <= 0) return null;
  const [d] = await db.select().from(diagnosticos).where(and(eq(diagnosticos.id, id), eq(diagnosticos.contaId, q.contaId), eq(diagnosticos.pessoaId, q.pessoaId), isNull(diagnosticos.concluidoEm))).limit(1);
  return d ?? null;
}

async function resultadoDe(db: Db, contaId: number, diagnosticoId: number): Promise<Partial<Resultado>> {
  const rs = await db.select({ afirmacaoId: respostas.afirmacaoId, nota: respostas.nota }).from(respostas).where(and(eq(respostas.diagnosticoId, diagnosticoId), eq(respostas.contaId, contaId)));
  return resultadoDoDiagnostico(rs.flatMap((r) => (AFIRMACOES.has(r.afirmacaoId) ? [{ engrenagem: AFIRMACOES.get(r.afirmacaoId)!, nota: r.nota }] : [])));
}

export function registrarRotasDoDiagnostico(app: Express, db: Db) {
  /** Abre (ou retoma) o diagnóstico de quem pergunta, com as respostas já dadas. */
  app.post("/api/diagnosticos/meu", exigirSessao, async (req, res) => {
    const q = await quemResponde(db, req);
    if (!q) return void res.status(404).json({ message: "Você não está em um time ativo." });
    let [d] = await db.select().from(diagnosticos).where(and(eq(diagnosticos.contaId, q.contaId), eq(diagnosticos.pessoaId, q.pessoaId), isNull(diagnosticos.concluidoEm))).orderBy(desc(diagnosticos.id)).limit(1);
    if (!d) [d] = await db.insert(diagnosticos).values({ contaId: q.contaId, timeId: q.timeId, pessoaId: q.pessoaId, visao: q.visao, versaoConteudo: afirmacoesJson.versao }).returning();
    const rs = await db.select({ afirmacaoId: respostas.afirmacaoId, nota: respostas.nota }).from(respostas).where(and(eq(respostas.diagnosticoId, d.id), eq(respostas.contaId, q.contaId)));
    res.json({ id: d.id, visao: d.visao, total: TOTAL, respostas: Object.fromEntries(rs.map((r) => [r.afirmacaoId, r.nota])) });
  });

  /** A situação de quem pergunta: concluiu algum? Tem um em andamento? (para a tela inicial) */
  app.get("/api/diagnosticos/situacao", exigirSessao, async (req, res) => {
    const q = await quemResponde(db, req);
    if (!q) return void res.status(404).json({ message: "Você não está em um time ativo." });
    const [d] = await db.select().from(diagnosticos).where(and(eq(diagnosticos.contaId, q.contaId), eq(diagnosticos.pessoaId, q.pessoaId))).orderBy(desc(diagnosticos.id)).limit(1);
    if (!d) return void res.json({ ultimoConcluidoEm: null, respondidasEmAndamento: 0 });
    const [{ n }] = d.concluidoEm ? [{ n: 0 }] : await db.select({ n: sql<number>`count(*)::int` }).from(respostas).where(and(eq(respostas.diagnosticoId, d.id), eq(respostas.contaId, q.contaId)));
    const [ultimo] = await db.select({ em: diagnosticos.concluidoEm }).from(diagnosticos).where(and(eq(diagnosticos.contaId, q.contaId), eq(diagnosticos.pessoaId, q.pessoaId), isNotNull(diagnosticos.concluidoEm))).orderBy(desc(diagnosticos.concluidoEm)).limit(1);
    res.json({ ultimoConcluidoEm: ultimo?.em ?? null, respondidasEmAndamento: n });
  });

  /** Grava (ou corrige) uma resposta. Cada toque salva: dá para parar e voltar depois. */
  app.put("/api/diagnosticos/:id/respostas", exigirSessao, async (req, res) => {
    const v = respostaSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const d = await meuDiagnostico(db, req, req.params.id as string);
    if (!d) return void res.status(404).json({ message: "Diagnóstico não encontrado" });
    await db.insert(respostas).values({ contaId: d.contaId, diagnosticoId: d.id, afirmacaoId: v.data.afirmacaoId, nota: v.data.nota })
      .onConflictDoUpdate({ target: [respostas.diagnosticoId, respostas.afirmacaoId], set: { nota: v.data.nota } });
    res.status(204).end();
  });

  app.post("/api/diagnosticos/:id/concluir", exigirSessao, async (req, res) => {
    const d = await meuDiagnostico(db, req, req.params.id as string);
    if (!d) return void res.status(404).json({ message: "Diagnóstico não encontrado" });
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(respostas).where(and(eq(respostas.diagnosticoId, d.id), eq(respostas.contaId, d.contaId)));
    if (n < TOTAL) return void res.status(422).json({ message: `Faltam ${TOTAL - n} afirmações.` });
    await db.update(diagnosticos).set({ concluidoEm: new Date() }).where(and(eq(diagnosticos.id, d.id), eq(diagnosticos.contaId, d.contaId)));
    res.status(204).end();
  });

  /** O resultado do time ativo, para a gestora: a visão dela e a média do time. */
  app.get("/api/diagnosticos/resultado", exigirGestor, async (req, res) => {
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json({ gestor: null, time: { resultado: null, responderam: 0, minimo: MINIMO_PARA_MEDIA_DO_TIME } });
    const concluidos = await db.select().from(diagnosticos)
      .where(and(eq(diagnosticos.contaId, contaId), eq(diagnosticos.timeId, t.id), isNotNull(diagnosticos.concluidoEm)))
      .orderBy(desc(diagnosticos.concluidoEm));
    // O mais recente de cada pessoa.
    const ultimo = new Map<number, (typeof concluidos)[number]>();
    for (const d of concluidos) if (!ultimo.has(d.pessoaId)) ultimo.set(d.pessoaId, d);

    let gestor: { resultado: Resultado; geral: number; faixa: string; foco: ChaveEngrenagem; data: Date } | null = null;
    const doTime: Resultado[] = [];
    for (const d of ultimo.values()) {
      const r = await resultadoDe(db, contaId, d.id);
      if (!completo(r)) continue;
      if (d.visao === "gestor") gestor = { resultado: r, geral: geral(r), faixa: faixaDe(geral(r)).nome, foco: maisFraca(r), data: d.concluidoEm! };
      else doTime.push(r);
    }
    const media = mediaDoTime(doTime);
    res.json({
      gestor,
      time: { resultado: media, geral: media ? geral(media) : null, responderam: doTime.length, minimo: MINIMO_PARA_MEDIA_DO_TIME },
      distancia: gestor && media ? maiorDistancia(gestor.resultado, media) : null,
    });
  });

  /** Quem do time já respondeu. Só o sim ou não, nunca as notas. */
  app.get("/api/diagnosticos/quem-respondeu", exigirGestor, async (req, res) => {
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json([]);
    const lista = await db.select({ id: pessoas.id, nome: pessoas.nome, ehGestor: pessoas.ehGestor }).from(pessoas).where(and(eq(pessoas.contaId, contaId), eq(pessoas.timeId, t.id), eq(pessoas.ativa, true)));
    const feitos = await db.select({ pessoaId: diagnosticos.pessoaId }).from(diagnosticos).where(and(eq(diagnosticos.contaId, contaId), eq(diagnosticos.timeId, t.id), isNotNull(diagnosticos.concluidoEm)));
    const ja = new Set(feitos.map((f) => f.pessoaId));
    res.json(lista.map((p) => ({ ...p, respondeu: ja.has(p.id) })));
  });
}
