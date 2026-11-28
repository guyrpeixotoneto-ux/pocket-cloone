// Regras do método, em funções puras. A tela e o servidor usam as mesmas.
// Fonte: livro "No Ritmo da Excelência" (apêndices A1 e A4) e o Cloone
// (shared/motorMaturidade.ts, client/src/lib/motorExcelencia.ts).
import faixasJson from "./conteudo/faixas.json" with { type: "json" };
import engrenagensJson from "./conteudo/engrenagens.json" with { type: "json" };

export type ChaveEngrenagem = "rotina" | "equipe" | "cliente" | "acoes" | "padrao" | "auditoria" | "meta";
export const ENGRENAGENS = engrenagensJson.engrenagens as { chave: ChaveEngrenagem; nome: string; cor: string; tese: string; capitulo: number; ordem: number }[];
export type Faixa = { min: number; max: number; nome: string };
export const FAIXAS = faixasJson.faixas as Faixa[];

/** Média de 1 a 5 vira percentual: 1 = 0%, 3 = 50%, 5 = 100%. */
export function percentualDaMedia(media: number): number {
  if (!Number.isFinite(media)) return 0;
  const m = Math.min(5, Math.max(1, media));
  return Math.round(((m - 1) / 4) * 100);
}

export function faixaDe(percentual: number): Faixa {
  const p = Math.round(Math.min(100, Math.max(0, percentual)));
  return FAIXAS.find((f) => p >= f.min && p <= f.max) ?? FAIXAS[0];
}

export type Resultado = Record<ChaveEngrenagem, number>;

/** Respostas (afirmação → nota 1..5) viram percentual por engrenagem. Engrenagem sem resposta fica de fora. */
export function resultadoDoDiagnostico(respostas: { engrenagem: ChaveEngrenagem; nota: number }[]): Partial<Resultado> {
  const soma: Partial<Record<ChaveEngrenagem, number>> = {};
  const n: Partial<Record<ChaveEngrenagem, number>> = {};
  for (const r of respostas) {
    if (!Number.isInteger(r.nota) || r.nota < 1 || r.nota > 5) continue;
    soma[r.engrenagem] = (soma[r.engrenagem] ?? 0) + r.nota;
    n[r.engrenagem] = (n[r.engrenagem] ?? 0) + 1;
  }
  const out: Partial<Resultado> = {};
  for (const e of ENGRENAGENS) if (n[e.chave]) out[e.chave] = percentualDaMedia(soma[e.chave]! / n[e.chave]!);
  return out;
}

export function geral(r: Resultado): number {
  return Math.round(ENGRENAGENS.reduce((s, e) => s + r[e.chave], 0) / ENGRENAGENS.length);
}

/** A engrenagem foco: a mais fraca. Empate fica com a que vem antes na Sequência do livro. */
export function maisFraca(r: Resultado): ChaveEngrenagem {
  return ENGRENAGENS.reduce((m, e) => (r[e.chave] < r[m] ? e.chave : m), ENGRENAGENS[0].chave);
}

/** Onde a visão do gestor e a do time mais se afastam. Positivo: o gestor vê melhor do que o time vive. */
export function maiorDistancia(gestor: Resultado, time: Resultado): { engrenagem: ChaveEngrenagem; diferenca: number } {
  let melhor = { engrenagem: ENGRENAGENS[0].chave, diferenca: 0 };
  for (const e of ENGRENAGENS) {
    const d = gestor[e.chave] - time[e.chave];
    if (Math.abs(d) > Math.abs(melhor.diferenca)) melhor = { engrenagem: e.chave, diferenca: d };
  }
  return melhor;
}

/**
 * A visão do time é a média das visões individuais. Só aparece com pelo menos
 * MINIMO_PARA_MEDIA_DO_TIME respostas: com menos, a gestora deduziria quem respondeu o quê.
 */
export const MINIMO_PARA_MEDIA_DO_TIME = 3;
export function mediaDoTime(resultados: Resultado[]): Resultado | null {
  if (resultados.length < MINIMO_PARA_MEDIA_DO_TIME) return null;
  const out = {} as Resultado;
  for (const e of ENGRENAGENS) out[e.chave] = Math.round(resultados.reduce((s, r) => s + r[e.chave], 0) / resultados.length);
  return out;
}

/** Diagnóstico completo: todas as engrenagens com resposta. */
export function completo(r: Partial<Resultado>): r is Resultado {
  return ENGRENAGENS.every((e) => typeof r[e.chave] === "number");
}
