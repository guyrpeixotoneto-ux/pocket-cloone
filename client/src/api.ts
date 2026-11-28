// Chamadas à API. Erro vem sempre como { message }.
export class ErroDaApi extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(caminho: string, opcoes: { method?: string; json?: unknown } = {}): Promise<T> {
  const r = await fetch(caminho, {
    method: opcoes.method ?? "GET",
    headers: opcoes.json !== undefined ? { "content-type": "application/json" } : undefined,
    body: opcoes.json !== undefined ? JSON.stringify(opcoes.json) : undefined,
    credentials: "same-origin",
  });
  if (r.status === 204) return undefined as T;
  const corpo = await r.json().catch(() => null);
  if (!r.ok) throw new ErroDaApi(r.status, corpo?.message ?? "Algo deu errado. Tente de novo.");
  return corpo as T;
}

export type Eu =
  | { tipo: "gestor"; conta: { id: number; nome: string; email: string; cargo: string | null; assinaturaStatus: string }; time: { id: number; nome: string; cicloInicio: string | null } | null }
  | { tipo: "pessoa"; pessoa: { id: number; nome: string; funcao: string | null }; time: { id: number; nome: string }; gestora: string };

export type PessoaDoTime = { id: number; nome: string; funcao: string | null; whatsapp: string | null; ehGestor: boolean; ativa: boolean; link: string | null };
export type TimeDaConta = { id: number; nome: string; ativo: boolean; cicloInicio: string | null };

export type Estado = "nao_se_aplica" | "futuro" | "pendente" | "feito" | "falta";
export type Combinado = { id: number; nome: string; donoId: number; donoNome: string | null; horario: string; dias: number[]; prova: "toque" | "foto"; ativo: boolean; desde: string };
export type Semana = {
  segunda: string; hoje: string; dias: string[]; aderencia: number | null;
  linhas: { combinadoId: number; donoId: number; estados: Estado[]; aderencia: number | null; faltas: number; combinado: Combinado; provas: Record<string, string> }[];
};
export type ItemDeHoje = Combinado & { estado: Estado; fotoUrl: string | null };
export type Hoje = { hoje: string; itens: ItemDeHoje[] };

export type SituacaoDoPrazo = "feita" | "vencida" | "vence_hoje" | "vence_amanha" | "no_prazo";
export type Acao = {
  id: number; titulo: string; donoId: number; donoNome: string; prazo: string; status: "a_fazer" | "fazendo" | "feita";
  situacao: SituacaoDoPrazo; origem: string; origemRef: string | null; provaCombinada: string; provaRegistrada: string | null;
  fotoUrl: string | null; concluidaEm: string | null; motivoDaReabertura: string | null;
};
