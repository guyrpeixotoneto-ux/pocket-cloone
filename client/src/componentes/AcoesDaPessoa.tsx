import { useEffect, useState } from "react";
import { api, type Acao } from "../api";
import { ChipDoPrazo } from "../telas/Acoes";
import { ConcluirAcao } from "./ModaisDeAcao";

/** No celular de quem é do time: as ações abertas dela, para começar e concluir com prova. */
export function AcoesDaPessoa() {
  const [lista, setLista] = useState<Acao[]>([]);
  const [concluindo, setConcluindo] = useState<Acao | null>(null);
  const carregar = () => api<Acao[]>("/api/acoes").then((l) => setLista(l.filter((a) => a.status !== "feita"))).catch(() => undefined);
  useEffect(() => { void carregar(); }, []);

  async function comecar(a: Acao) {
    await api(`/api/acoes/${a.id}`, { method: "PATCH", json: { status: "fazendo" } }).catch(() => undefined);
    void carregar();
  }

  if (lista.length === 0) return null;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <b style={{ fontSize: 13, color: "var(--titulo)" }}>Suas ações</b>
      {lista.map((a) => (
        <div className="tarefa" key={a.id} style={{ borderLeft: `4px solid ${a.situacao === "vencida" ? "var(--mal)" : "var(--al)"}` }}>
          <div className="t">
            <b>{a.titulo}</b>
            <span><ChipDoPrazo a={a} /> prova: {a.provaCombinada}</span>
            {a.motivoDaReabertura && <span style={{ color: "var(--mal-t)" }}>Reaberta: {a.motivoDaReabertura}</span>}
          </div>
          {a.status === "a_fazer" ? <button className="bt sec pq" onClick={() => comecar(a)}>Começar</button> : <button className="bt pq" onClick={() => setConcluindo(a)}>Concluir</button>}
        </div>
      ))}
      {concluindo && <ConcluirAcao acao={concluindo} aoFechar={() => setConcluindo(null)} aoConcluir={() => { setConcluindo(null); void carregar(); }} />}
    </div>
  );
}
