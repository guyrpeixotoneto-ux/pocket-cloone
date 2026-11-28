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
