// A semana da rotina: o estado de cada combinado em cada dia e a aderência.
// "Combinado é regra; dia é fato." O combinado diz o que deve acontecer, a execução registra se aconteceu.
import { diaDaSemana, somarDias } from "./datas.js";

/** `desde`: o dia em que o combinado passou a valer. Antes dele, nada é devido. */
export type CombinadoDaGrade = { id: number; dias: number[]; horario: string; donoId: number; desde?: string };
export type ExecucaoDaGrade = { combinadoId: number; dia: string; feito: boolean };

/**
 * nao_se_aplica: o combinado não é desse dia da semana.
 * futuro: dia que ainda não chegou.
 * pendente: hoje, antes do horário, ainda sem registro.
 * feito: feito com prova.
 * falta: passou o horário (ou o dia) sem ser feito, ou alguém marcou que não foi feito.
 */
export type Estado = "nao_se_aplica" | "futuro" | "pendente" | "feito" | "falta";

export function estadoDoDia(c: CombinadoDaGrade, dia: string, exec: ExecucaoDaGrade | undefined, agora: { data: string; hora: string }): Estado {
  if (!c.dias.includes(diaDaSemana(dia)) || (c.desde && dia < c.desde)) return "nao_se_aplica";
  if (exec) return exec.feito ? "feito" : "falta";
  if (dia > agora.data) return "futuro";
  if (dia === agora.data && agora.hora <= c.horario) return "pendente";
  return "falta";
}

export function gradeDaSemana(combinados: CombinadoDaGrade[], execucoes: ExecucaoDaGrade[], segunda: string, agora: { data: string; hora: string }) {
  const porChave = new Map(execucoes.map((e) => [`${e.combinadoId}|${e.dia}`, e]));
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
  const linhas = combinados.map((c) => {
    const estados = dias.map((d) => estadoDoDia(c, d, porChave.get(`${c.id}|${d}`), agora));
    return { combinadoId: c.id, donoId: c.donoId, estados, aderencia: aderenciaDe(estados), faltas: estados.filter((e) => e === "falta").length };
  });
  return { dias, linhas, aderencia: aderenciaDe(linhas.flatMap((l) => l.estados)) };
}

/** Feitos sobre os devidos. Pendente, futuro e "não se aplica" não contam. Sem nada devido: null. */
export function aderenciaDe(estados: Estado[]): number | null {
  const feitos = estados.filter((e) => e === "feito").length;
  const devidos = feitos + estados.filter((e) => e === "falta").length;
  return devidos ? Math.round((feitos / devidos) * 100) : null;
}

/** Pode registrar nesse dia? Só dias do combinado, e nunca no futuro. */
export function podeRegistrar(c: CombinadoDaGrade, dia: string, hoje: string): { ok: true } | { ok: false; motivo: string } {
  if (dia > hoje) return { ok: false, motivo: "Esse dia ainda não chegou." };
  if (c.desde && dia < c.desde) return { ok: false, motivo: "Nesse dia o combinado ainda não existia." };
  if (!c.dias.includes(diaDaSemana(dia))) return { ok: false, motivo: "Esse combinado não é desse dia da semana." };
  return { ok: true };
}
