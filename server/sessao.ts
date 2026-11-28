// Senha, sessão e cookie. Sem biblioteca de autenticação: scrypt do Node,
// token aleatório no cookie e só o sha256 dele no banco.
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import type { Request, Response, NextFunction } from "express";
import { and, eq, gt } from "drizzle-orm";
import { sessoes, pessoas } from "../shared/schema.js";
import type { Db } from "./db.js";

const scrypt = promisify(scryptCb) as (s: string, sal: Buffer, n: number) => Promise<Buffer>;
export const COOKIE = "pc_sessao";
const TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000;

export async function hashDaSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const h = await scrypt(senha, sal, 64);
  return `scrypt$${sal.toString("base64")}$${h.toString("base64")}`;
}

export async function senhaConfere(senha: string, guardado: string): Promise<boolean> {
  const [alg, sal, hash] = guardado.split("$");
  if (alg !== "scrypt" || !sal || !hash) return false;
  const esperado = Buffer.from(hash, "base64");
  const h = await scrypt(senha, Buffer.from(sal, "base64"), esperado.length);
  return timingSafeEqual(h, esperado);
}

export const novoToken = () => randomBytes(24).toString("base64url");
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export type Sessao = { contaId: number; pessoaId: number | null; tipo: "gestor" | "pessoa" };
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      sessao?: Sessao;
    }
  }
}

export async function abrirSessao(db: Db, res: Response, s: Sessao) {
  const token = novoToken();
  await db.insert(sessoes).values({ tokenHash: sha(token), contaId: s.contaId, pessoaId: s.pessoaId, tipo: s.tipo, expiraEm: new Date(Date.now() + TRINTA_DIAS) });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: TRINTA_DIAS, path: "/" });
}

export async function fecharSessao(db: Db, req: Request, res: Response) {
  const t = lerCookie(req);
  if (t) await db.delete(sessoes).where(eq(sessoes.tokenHash, sha(t)));
  res.clearCookie(COOKIE, { path: "/" });
}

function lerCookie(req: Request): string | null {
  const bruto = req.headers.cookie ?? "";
  for (const parte of bruto.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === COOKIE) return decodeURIComponent(v.join("="));
  }
  return null;
}

/** Lê a sessão do cookie. Uma pessoa desativada do time perde o acesso na hora. */
export function carregarSessao(db: Db) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const t = lerCookie(req);
      if (t) {
        const [s] = await db.select().from(sessoes).where(and(eq(sessoes.tokenHash, sha(t)), gt(sessoes.expiraEm, new Date()))).limit(1);
        if (s) {
          let valida = true;
          if (s.tipo === "pessoa" && s.pessoaId) {
            const [p] = await db.select({ ativa: pessoas.ativa }).from(pessoas).where(and(eq(pessoas.id, s.pessoaId), eq(pessoas.contaId, s.contaId))).limit(1);
            valida = !!p?.ativa;
          }
          if (valida) req.sessao = { contaId: s.contaId, pessoaId: s.pessoaId, tipo: s.tipo as Sessao["tipo"] };
        }
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}

/** Só a dona da conta. A conta vem da sessão, nunca do corpo da requisição. */
export function exigirGestor(req: Request, res: Response, next: NextFunction) {
  if (!req.sessao) return void res.status(401).json({ message: "Entre na sua conta" });
  if (req.sessao.tipo !== "gestor") return void res.status(403).json({ message: "Só quem lidera o time pode fazer isso" });
  next();
}

export function exigirSessao(req: Request, res: Response, next: NextFunction) {
  if (!req.sessao) return void res.status(401).json({ message: "Entre na sua conta" });
  next();
}

export function contaDa(req: Request): number {
  if (!req.sessao) throw new Error("Rota sem exigirSessao");
  return req.sessao.contaId;
}
