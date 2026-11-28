// Ações: a gestora abre, com dono, prazo e a prova combinada. O dono começa e
// conclui com a prova (texto ou foto). A gestora pode reabrir se a prova não confere.
import type { Express, Request } from "express";
import { and, eq } from "drizzle-orm";
import { acoes, arquivos, pessoas } from "../../shared/schema.js";
import { acaoEdicaoSchema, acaoSchema, concluirAcaoSchema, primeiroErro, reabrirAcaoSchema } from "../../shared/validacao.js";
import { ordenarAcoes, pedeAtencao, provaValida, situacaoDoPrazo, type StatusDaAcao } from "../../shared/acoes.js";
import { agoraNoFuso } from "../../shared/datas.js";
import type { Db } from "../db.js";
import { contaDa, exigirGestor, exigirSessao } from "../sessao.js";
import { timeAtivo } from "./conta.js";
import { pessoaDoTime } from "./rotina.js";

type Linha = { a: typeof acoes.$inferSelect; donoNome: string };

function publica({ a, donoNome }: Linha, hoje: string) {
  return {
    id: a.id, titulo: a.titulo, donoId: a.donoId, donoNome, prazo: a.prazo, status: a.status as StatusDaAcao,
    situacao: situacaoDoPrazo(a.prazo, a.status as StatusDaAcao, hoje),
    origem: a.origem, origemRef: a.origemRef, provaCombinada: a.provaCombinada, provaRegistrada: a.provaRegistrada,
    fotoUrl: a.arquivoId ? `/api/arquivos/${a.arquivoId}` : null, concluidaEm: a.concluidaEm, motivoDaReabertura: a.motivoDaReabertura,
  };
}

/** A ação desta conta e do time ativo. A pessoa do time só enxerga as dela. */
async function acaoVisivel(db: Db, req: Request, idBruto: unknown): Promise<Linha | null> {
  const id = Number(idBruto);
  if (!Number.isInteger(id) || id <= 0) return null;
  const contaId = contaDa(req);
  const t = await timeAtivo(db, contaId);
  if (!t) return null;
  const filtros = [eq(acoes.id, id), eq(acoes.contaId, contaId), eq(acoes.timeId, t.id)];
  if (req.sessao!.tipo === "pessoa") filtros.push(eq(acoes.donoId, req.sessao!.pessoaId!));
  const [l] = await db.select({ a: acoes, donoNome: pessoas.nome }).from(acoes)
    .innerJoin(pessoas, and(eq(pessoas.id, acoes.donoId), eq(pessoas.contaId, acoes.contaId))).where(and(...filtros)).limit(1);
  return l ?? null;
}

export function registrarRotasDasAcoes(app: Express, db: Db) {
  app.get("/api/acoes", exigirSessao, async (req, res) => {
    const contaId = contaDa(req);
    const hoje = agoraNoFuso().data;
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.json([]);
    const filtros = [eq(acoes.contaId, contaId), eq(acoes.timeId, t.id)];
    if (req.sessao!.tipo === "pessoa") filtros.push(eq(acoes.donoId, req.sessao!.pessoaId!));
    const lista = await db.select({ a: acoes, donoNome: pessoas.nome }).from(acoes)
      .innerJoin(pessoas, and(eq(pessoas.id, acoes.donoId), eq(pessoas.contaId, acoes.contaId))).where(and(...filtros));
    let saida = ordenarAcoes(lista.map((l) => publica(l, hoje)));
    if (req.query.filtro === "atencao") saida = saida.filter((a) => pedeAtencao(a.situacao));
    res.json(saida);
  });

  app.post("/api/acoes", exigirGestor, async (req, res) => {
    const v = acaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const contaId = contaDa(req);
    const t = await timeAtivo(db, contaId);
    if (!t) return void res.status(409).json({ message: "Crie um time antes." });
    const dono = await pessoaDoTime(db, contaId, t.id, v.data.donoId);
    if (!dono) return void res.status(400).json({ message: "O dono precisa ser alguém do time." });
    const [a] = await db.insert(acoes).values({ contaId, timeId: t.id, ...v.data, criadaPor: req.sessao!.pessoaId }).returning();
    res.status(201).json(publica({ a, donoNome: dono.nome }, agoraNoFuso().data));
  });

  /** Editar. A gestora muda tudo (menos concluir); o dono só move entre "a fazer" e "fazendo". */
  app.patch("/api/acoes/:id", exigirSessao, async (req, res) => {
    const v = acaoEdicaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const l = await acaoVisivel(db, req, req.params.id);
    if (!l) return void res.status(404).json({ message: "Ação não encontrada" });
    if (l.a.status === "feita") return void res.status(422).json({ message: "Ação feita não muda. Reabra se a prova não confere." });
    const ehGestora = req.sessao!.tipo === "gestor";
    if (!ehGestora && Object.keys(v.data).some((k) => k !== "status")) return void res.status(403).json({ message: "Só quem lidera muda a ação. Você pode começar ou concluir." });
    let donoNome = l.donoNome;
    if (v.data.donoId) {
      const dono = await pessoaDoTime(db, l.a.contaId, l.a.timeId, v.data.donoId);
      if (!dono) return void res.status(400).json({ message: "O dono precisa ser alguém do time." });
      donoNome = dono.nome;
    }
    const [a] = await db.update(acoes).set(v.data).where(and(eq(acoes.id, l.a.id), eq(acoes.contaId, l.a.contaId))).returning();
    res.json(publica({ a, donoNome }, agoraNoFuso().data));
  });

  /** Concluir exige a prova: um texto de verdade ou uma foto. */
  app.post("/api/acoes/:id/concluir", exigirSessao, async (req, res) => {
    const v = concluirAcaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const l = await acaoVisivel(db, req, req.params.id);
    if (!l) return void res.status(404).json({ message: "Ação não encontrada" });
    if (l.a.status === "feita") return void res.status(422).json({ message: "Essa ação já está feita." });
    if (!provaValida({ texto: v.data.provaRegistrada, arquivoId: v.data.arquivoId })) {
      return void res.status(422).json({ message: `Sem prova, a ação continua aberta. Combinado: ${l.a.provaCombinada}.` });
    }
    if (v.data.arquivoId) {
      const filtros = [eq(arquivos.id, v.data.arquivoId), eq(arquivos.contaId, l.a.contaId)];
      if (req.sessao!.tipo === "pessoa") filtros.push(eq(arquivos.enviadoPor, req.sessao!.pessoaId!));
      const [f] = await db.select({ id: arquivos.id }).from(arquivos).where(and(...filtros)).limit(1);
      if (!f) return void res.status(400).json({ message: "Foto não encontrada. Envie de novo." });
    }
    const [a] = await db.update(acoes)
      .set({ status: "feita", provaRegistrada: v.data.provaRegistrada ?? null, arquivoId: v.data.arquivoId ?? null, concluidaPor: req.sessao!.pessoaId, concluidaEm: new Date(), motivoDaReabertura: null })
      .where(and(eq(acoes.id, l.a.id), eq(acoes.contaId, l.a.contaId))).returning();
    res.json(publica({ a, donoNome: l.donoNome }, agoraNoFuso().data));
  });

  /** A prova não confere: a gestora reabre e diz por quê. */
  app.post("/api/acoes/:id/reabrir", exigirGestor, async (req, res) => {
    const v = reabrirAcaoSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const l = await acaoVisivel(db, req, req.params.id);
    if (!l) return void res.status(404).json({ message: "Ação não encontrada" });
    if (l.a.status !== "feita") return void res.status(422).json({ message: "Só dá para reabrir uma ação feita." });
    const [a] = await db.update(acoes).set({ status: "fazendo", concluidaEm: null, concluidaPor: null, motivoDaReabertura: v.data.motivo })
      .where(and(eq(acoes.id, l.a.id), eq(acoes.contaId, l.a.contaId))).returning();
    res.json(publica({ a, donoNome: l.donoNome }, agoraNoFuso().data));
  });
}
