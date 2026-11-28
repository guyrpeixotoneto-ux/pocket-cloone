// Régua 0-1-3, aderência da rotina e Teste da Ordem.

/** A Régua 0-1-3: 0 quebrou, 1 fez pela metade, 3 fez direito. O "1" vale um terço. */
export type Nota013 = 0 | 1 | 3;
export function notaDaVerificacao(notas: Nota013[]): number | null {
  if (notas.length === 0) return null;
  for (const n of notas) if (n !== 0 && n !== 1 && n !== 3) throw new Error("A régua só admite 0, 1 ou 3");
  return Math.round((notas.reduce<number>((s, n) => s + n, 0) / (3 * notas.length)) * 100);
}
export const PISO_DA_VERIFICACAO = 80;

/**
 * Aderência: combinados feitos com prova sobre os combinados devidos.
 * Um combinado do dia de hoje que ainda não venceu o horário não conta como devido.
 */
export type Execucao = { devido: boolean; feito: boolean; aindaNoPrazo?: boolean };
export function aderencia(execucoes: Execucao[]): number | null {
  const devidas = execucoes.filter((e) => e.devido && !(e.aindaNoPrazo && !e.feito));
  if (devidas.length === 0) return null;
  return Math.round((devidas.filter((e) => e.feito).length / devidas.length) * 100);
}
export const PISO_DA_ADERENCIA = 80;

/**
 * O Teste da Ordem: antes de cobrar meta, três perguntas nesta ordem.
 * Devolve a primeira que falhou, porque é nela que está o problema.
 */
export type EntradaDaOrdem = { combinadosComDonoEHorario: number; aderencia: number | null; ultimaVerificacao: number | null };
export type Pergunta = "rotina_existe" | "rotina_cumprida" | "auditoria_confirma";
export function testeDaOrdem(e: EntradaDaOrdem): { podeCobrar: boolean; travouEm: Pergunta | null } {
  if (e.combinadosComDonoEHorario <= 0) return { podeCobrar: false, travouEm: "rotina_existe" };
  if (e.aderencia === null || e.aderencia < PISO_DA_ADERENCIA) return { podeCobrar: false, travouEm: "rotina_cumprida" };
  if (e.ultimaVerificacao === null || e.ultimaVerificacao < PISO_DA_VERIFICACAO) return { podeCobrar: false, travouEm: "auditoria_confirma" };
  return { podeCobrar: true, travouEm: null };
}

/** Tarefa crítica que só uma pessoa faz sozinha é a armadilha do herói. */
export type Nivel = 0 | 1 | 2; // 0 não sabe · 1 em treino · 2 faz sozinho
export function armadilhaDoHeroi(saberes: Record<string, Nivel>): { risco: boolean; unicoDono: string | null } {
  const sozinhos = Object.entries(saberes).filter(([, n]) => n === 2).map(([k]) => k);
  return { risco: sozinhos.length <= 1, unicoDono: sozinhos.length === 1 ? sozinhos[0] : null };
}

/** eNPS e NPS: % promotores (9-10) menos % detratores (0-6). */
export function nps(notas: number[]): number | null {
  const v = notas.filter((n) => Number.isInteger(n) && n >= 0 && n <= 10);
  if (v.length === 0) return null;
  return Math.round(((v.filter((n) => n >= 9).length - v.filter((n) => n <= 6).length) / v.length) * 100);
}
