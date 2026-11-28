// Cadastro, entrar, sair e "quem sou eu".
import type { Express, Request } from "express";
import { and, eq } from "drizzle-orm";
import { contas, times, pessoas } from "../../shared/schema.js";
import { cadastroSchema, entrarSchema, primeiroErro } from "../../shared/validacao.js";
import type { Db } from "../db.js";
import { abrirSessao, exigirSessao, fecharSessao, hashDaSenha, novoToken, senhaConfere, contaDa } from "../sessao.js";

/** O time ativo da conta. Toda conta tem exatamente um. */
export async function timeAtivo(db: Db, contaId: number) {
  const [t] = await db.select().from(times).where(and(eq(times.contaId, contaId), eq(times.ativo, true))).limit(1);
  return t ?? null;
}

/** O registro da gestora dentro do time ativo. */
export async function gestorDoTime(db: Db, contaId: number, timeId: number) {
  const [p] = await db.select().from(pessoas).where(and(eq(pessoas.contaId, contaId), eq(pessoas.timeId, timeId), eq(pessoas.ehGestor, true))).limit(1);
  return p ?? null;
}

const hoje = () => new Date().toISOString().slice(0, 10);

export function registrarRotasDeConta(app: Express, db: Db) {
  app.post("/api/conta", async (req, res) => {
    const v = cadastroSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const d = v.data;
    const [existe] = await db.select({ id: contas.id }).from(contas).where(eq(contas.email, d.email)).limit(1);
    if (existe) return void res.status(409).json({ message: "Já existe uma conta com este e-mail. Entre com a sua senha." });
    const senhaHash = await hashDaSenha(d.senha);
    const criado = await db.transaction(async (tx) => {
      const [c] = await tx.insert(contas).values({ nome: d.nome, email: d.email, senhaHash, cargo: d.cargo, whatsapp: d.whatsapp }).returning();
      const [t] = await tx.insert(times).values({ contaId: c.id, nome: d.nomeDoTime, cicloInicio: hoje() }).returning();
      const [p] = await tx.insert(pessoas).values({ contaId: c.id, timeId: t.id, nome: d.nome, funcao: d.cargo ?? "Gestão", whatsapp: d.whatsapp, linkToken: novoToken(), ehGestor: true }).returning();
      return { c, p };
    });
    await abrirSessao(db, res, { contaId: criado.c.id, pessoaId: criado.p.id, tipo: "gestor" });
    res.status(201).json(await quemSouEu(db, { contaId: criado.c.id, pessoaId: criado.p.id, tipo: "gestor" }));
  });

  app.post("/api/entrar", async (req, res) => {
    const v = entrarSchema.safeParse(req.body);
    if (!v.success) return void res.status(400).json({ message: primeiroErro(v.error) });
    const [c] = await db.select().from(contas).where(eq(contas.email, v.data.email)).limit(1);
    // A mesma resposta para e-mail que não existe e senha errada: não confirma quem tem conta.
    if (!c || !(await senhaConfere(v.data.senha, c.senhaHash))) return void res.status(401).json({ message: "E-mail ou senha não conferem." });
    const t = await timeAtivo(db, c.id);
    const g = t ? await gestorDoTime(db, c.id, t.id) : null;
    await abrirSessao(db, res, { contaId: c.id, pessoaId: g?.id ?? null, tipo: "gestor" });
    res.json(await quemSouEu(db, { contaId: c.id, pessoaId: g?.id ?? null, tipo: "gestor" }));
  });

  app.post("/api/sair", async (req, res) => {
    await fecharSessao(db, req, res);
    res.status(204).end();
  });

  app.get("/api/eu", exigirSessao, async (req: Request, res) => {
    const eu = await quemSouEu(db, req.sessao!);
    if (!eu) return void res.status(401).json({ message: "Entre na sua conta" });
    res.json(eu);
  });

  // usado só para silenciar o aviso de variável não lida em alguns editores
  void contaDa;
}

export type Eu =
  | { tipo: "gestor"; conta: { id: number; nome: string; email: string; cargo: string | null; assinaturaStatus: string }; time: { id: number; nome: string; cicloInicio: string | null } | null }
  | { tipo: "pessoa"; pessoa: { id: number; nome: string; funcao: string | null }; time: { id: number; nome: string }; gestora: string };

/** O que o app precisa saber de quem está logado. A pessoa do time não vê e-mail nem dados da conta. */
export async function quemSouEu(db: Db, s: { contaId: number; pessoaId: number | null; tipo: "gestor" | "pessoa" }): Promise<Eu | null> {
  const [c] = await db.select().from(contas).where(eq(contas.id, s.contaId)).limit(1);
  if (!c) return null;
  const t = await timeAtivo(db, c.id);
  if (s.tipo === "gestor") {
    return {
      tipo: "gestor",
      conta: { id: c.id, nome: c.nome, email: c.email, cargo: c.cargo, assinaturaStatus: c.assinaturaStatus },
      time: t ? { id: t.id, nome: t.nome, cicloInicio: t.cicloInicio } : null,
    };
  }
  if (!s.pessoaId || !t) return null;
  const [p] = await db.select().from(pessoas).where(and(eq(pessoas.id, s.pessoaId), eq(pessoas.contaId, c.id), eq(pessoas.timeId, t.id))).limit(1);
  if (!p || !p.ativa) return null;
  return { tipo: "pessoa", pessoa: { id: p.id, nome: p.nome, funcao: p.funcao }, time: { id: t.id, nome: t.nome }, gestora: c.nome.split(" ")[0] };
}
