// Ações: todo problema vira correção com dono, prazo e prova.
// "Ação sem prova é intenção." Só fica feita com a prova registrada.
import { somarDias } from "./datas.js";

export const STATUS_DA_ACAO = ["a_fazer", "fazendo", "feita"] as const;
export type StatusDaAcao = (typeof STATUS_DA_ACAO)[number];

export const ORIGENS = ["reuniao", "rotina", "diagnostico", "carta", "cliente", "auditoria", "um_a_um", "outro"] as const;
export type Origem = (typeof ORIGENS)[number];
export const NOME_DA_ORIGEM: Record<Origem, string> = {
  reuniao: "Reunião", rotina: "Rotina que falhou", diagnostico: "Diagnóstico", carta: "Carta",
  cliente: "Cliente", auditoria: "Auditoria", um_a_um: "Conversa 1:1", outro: "Outro",
};

export type SituacaoDoPrazo = "feita" | "vencida" | "vence_hoje" | "vence_amanha" | "no_prazo";

export function situacaoDoPrazo(prazo: string, status: StatusDaAcao, hoje: string): SituacaoDoPrazo {
  if (status === "feita") return "feita";
  if (prazo < hoje) return "vencida";
  if (prazo === hoje) return "vence_hoje";
  if (prazo === somarDias(hoje, 1)) return "vence_amanha";
  return "no_prazo";
}

/** Pede atenção: vencida, vence hoje ou amanhã. */
export const pedeAtencao = (s: SituacaoDoPrazo) => s === "vencida" || s === "vence_hoje" || s === "vence_amanha";

/** A prova vale se tiver um texto de verdade ou uma foto. */
export function provaValida(p: { texto?: string | null; arquivoId?: number | null }): boolean {
  return Boolean(p.arquivoId) || (p.texto ?? "").trim().length >= 3;
}

/** Ordem da lista: vencidas primeiro, depois pelo prazo mais próximo. Feitas por último, as mais recentes antes. */
export function ordenarAcoes<T extends { prazo: string; status: StatusDaAcao; concluidaEm?: string | Date | null }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => {
    if ((a.status === "feita") !== (b.status === "feita")) return a.status === "feita" ? 1 : -1;
    if (a.status === "feita") return String(b.concluidaEm ?? "").localeCompare(String(a.concluidaEm ?? ""));
    return a.prazo.localeCompare(b.prazo);
  });
}
