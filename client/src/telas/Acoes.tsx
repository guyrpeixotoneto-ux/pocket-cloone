import { useEffect, useState } from "react";
import { NOME_DA_ORIGEM, pedeAtencao, type Origem } from "@shared/acoes";
import { api, ErroDaApi, type Acao } from "../api";
import { Cabeca } from "../componentes/Moldura";
import { Icone } from "../componentes/Icone";
import { ConcluirAcao, NovaAcao, ReabrirAcao } from "../componentes/ModaisDeAcao";

const dm = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

export function ChipDoPrazo({ a }: { a: Acao }) {
  if (a.situacao === "feita") return <span className="chip ok">feita{a.concluidaEm ? ` ${new Date(a.concluidaEm).toLocaleDateString("pt-BR").slice(0, 5)}` : ""}</span>;
  if (a.situacao === "vencida") return <span className="chip mal">venceu {dm(a.prazo)}</span>;
  if (a.situacao === "vence_hoje") return <span className="chip al">vence hoje</span>;
  if (a.situacao === "vence_amanha") return <span className="chip al">vence amanhã</span>;
  return <span className="chip">{dm(a.prazo)}</span>;
}

export function Acoes() {
  const [lista, setLista] = useState<Acao[] | null>(null);
  const [filtro, setFiltro] = useState<"todas" | "atencao">("todas");
  const [nova, setNova] = useState(false);
  const [concluindo, setConcluindo] = useState<Acao | null>(null);
  const [reabrindo, setReabrindo] = useState<Acao | null>(null);
  const [erro, setErro] = useState("");

  async function carregar() {
    try { setLista(await api<Acao[]>("/api/acoes")); } catch (e) { setErro(e instanceof ErroDaApi ? e.message : "Sem conexão."); }
  }
  useEffect(() => { void carregar(); }, []);

  async function comecar(a: Acao) {
    try { await api(`/api/acoes/${a.id}`, { method: "PATCH", json: { status: "fazendo" } }); await carregar(); }
    catch (e) { setErro(e instanceof ErroDaApi ? e.message : "Sem conexão."); }
  }

  const visiveis = (lista ?? []).filter((a) => filtro === "todas" || pedeAtencao(a.situacao));
  const atencao = (lista ?? []).filter((a) => pedeAtencao(a.situacao)).length;
  const coluna = (status: Acao["status"], titulo: string) => {
    const itens = visiveis.filter((a) => a.status === status);
    return (
      <div className="col">
        <div className="col-h"><span>{titulo}</span><span className="chip">{itens.length}</span></div>
        {itens.length === 0 && <div className="vazio">Nada aqui.</div>}
        {itens.map((a) => (
          <article className="ac" key={a.id}>
            <b>{a.titulo}</b>
            <div className="meta"><span className="pessoa" style={{ fontSize: 13 }}>{a.donoNome.split(" ")[0]}</span><ChipDoPrazo a={a} /></div>
            <span className="pv">{a.status === "feita" ? `Prova: ${a.provaRegistrada ?? "foto"}` : `Prova combinada: ${a.provaCombinada}`}
              {a.fotoUrl && <> · <a className="lnk" href={a.fotoUrl} target="_blank" rel="noreferrer">ver foto</a></>}</span>
            {a.motivoDaReabertura && a.status !== "feita" && <span className="pv" style={{ color: "var(--mal-t)" }}>Reaberta: {a.motivoDaReabertura}</span>}
            <div className="pe">
              <span>{NOME_DA_ORIGEM[a.origem as Origem] ?? a.origem}</span>
              {a.status === "a_fazer" && <button className="bt sec pq" onClick={() => comecar(a)}>Começar</button>}
              {a.status === "fazendo" && <button className="bt pq" onClick={() => setConcluindo(a)}>Concluir</button>}
              {a.status === "feita" && <button className="bt fan pq" onClick={() => setReabrindo(a)}>Prova não confere</button>}
            </div>
          </article>
        ))}
      </div>
    );
  };

  return (
    <>
      <Cabeca ey="Engrenagem Ações" t1="Ações." t2="Todo problema vira correção com prova."
        sub="Cada ação tem dono, prazo e a prova combinada. Sem prova, ela continua aberta."
        acoes={<button className="bt" onClick={() => setNova(true)}><Icone nome="acoes" pequeno />Nova ação</button>} />
      <div className="abas" role="tablist">
        <button role="tab" aria-selected={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas <span>{lista?.length ?? 0}</span></button>
        <button role="tab" aria-selected={filtro === "atencao"} onClick={() => setFiltro("atencao")}>Pedem atenção <span>{atencao}</span></button>
      </div>
      {erro && <div className="aviso al" role="alert">{erro}</div>}
      {lista && lista.length === 0 ? (
        <section className="card"><div className="card-c" style={{ padding: 28, display: "grid", gap: 10, justifyItems: "start" }}>
          <h3 style={{ font: "700 18px var(--txt)", color: "var(--titulo)" }}>Nenhuma ação ainda.</h3>
          <p style={{ color: "var(--suave)" }}>Ação nasce de um problema: uma rotina que falhou, uma carta discutida na reunião, a engrenagem mais fraca do diagnóstico.</p>
          <button className="bt" onClick={() => setNova(true)}>Abrir a primeira ação</button>
        </div></section>
      ) : (
        <div className="kan">{coluna("a_fazer", "A fazer")}{coluna("fazendo", "Fazendo")}{coluna("feita", "Feita com prova")}</div>
      )}
      {nova && <NovaAcao aoFechar={() => setNova(false)} aoCriar={() => { setNova(false); void carregar(); }} />}
      {concluindo && <ConcluirAcao acao={concluindo} aoFechar={() => setConcluindo(null)} aoConcluir={() => { setConcluindo(null); void carregar(); }} />}
      {reabrindo && <ReabrirAcao acao={reabrindo} aoFechar={() => setReabrindo(null)} aoReabrir={() => { setReabrindo(null); void carregar(); }} />}
    </>
  );
}
