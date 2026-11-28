// O conteúdo do método vem empacotado no app (shared/conteudo). A API
// /api/conteudo/:tipo serve o mesmo, para quem precisar dele fora do app.
import afirmacoes from "@shared/conteudo/afirmacoes.json";
import cartas from "@shared/conteudo/cartas.json";
import missoes from "@shared/conteudo/missoes.json";
import { ENGRENAGENS, type ChaveEngrenagem } from "@shared/motor";

export type Carta = (typeof cartas.cartas)[number];
export type Missao = (typeof missoes.missoes)[number];
export const CARTAS = cartas.cartas;
export const MISSOES = missoes.missoes;
export const AFIRMACOES = afirmacoes.afirmacoes as { id: string; engrenagem: ChaveEngrenagem; texto: string }[];
export const ESCALA = afirmacoes.escala;
export const MANCHETES = afirmacoes.manchetes as Record<ChaveEngrenagem, string>;

export const ENG = Object.fromEntries(ENGRENAGENS.map((e) => [e.chave, e])) as Record<ChaveEngrenagem, (typeof ENGRENAGENS)[number]>;
/** Tom escuro da faixa do título, igual ao baralho físico. */
export const ESCURO: Record<ChaveEngrenagem, string> = {
  rotina: "#4c2a86", equipe: "#1e3a8a", cliente: "#9f1239", acoes: "#9a3412", padrao: "#115e59", auditoria: "#155e75", meta: "#86198f",
};
