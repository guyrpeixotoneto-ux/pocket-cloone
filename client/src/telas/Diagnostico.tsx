import { useEffect, useState } from "react";
import { ENGRENAGENS, FAIXAS, faixaDe, type ChaveEngrenagem, type Resultado } from "@shared/motor";
import { api, ErroDaApi } from "../api";
import { ENG } from "../conteudo";
import { Cabeca } from "../componentes/Moldura";
import { Questionario } from "../componentes/Questionario";

export type ResultadoDaApi = {
  gestor: { resultado: Resultado; geral: number; faixa: string; foco: ChaveEngrenagem; data: string } | null;
  time: { resultado: Resultado | null; geral: number | null; responderam: number; minimo: number };
  distancia: { engrenagem: ChaveEngrenagem; diferenca: number } | null;
};
type QuemRespondeu = { id: number; nome: string; ehGestor: boolean; respondeu: boolean }[];

const dataBR = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

export function Diagnostico() {
  const [aba, setAba] = useState<"resultado" | "responder" | "time">("resultado");
  const [r, setR] = useState<ResultadoDaApi | null>(null);
  const [quem, setQuem] = useState<QuemRespondeu>([]);
  const [erro, setErro] = useState("");

  async function carregar() {
    try {
      const [res, q] = await Promise.all([api<ResultadoDaApi>("/api/diagnosticos/resultado"), api<QuemRespondeu>("/api/diagnosticos/quem-respondeu")]);
      setR(res);
      setQuem(q);
      if (!res.gestor) setAba((a) => (a === "resultado" ? "responder" : a));
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }
  useEffect(() => { void carregar(); }, []);

  const doTime = quem.filter((p) => !p.ehGestor);
  const abas = (
    <div className="abas" role="tablist">
      <button role="tab" aria-selected={aba === "resultado"} onClick={() => setAba("resultado")}>Resultado</button>
      <button role="tab" aria-selected={aba === "responder"} onClick={() => setAba("responder")}>{r?.gestor ? "Responder de novo" : "Responder"} <span>63</span></button>
      <button role="tab" aria-selected={aba === "time"} onClick={() => setAba("time")}>Respostas do time <span>{doTime.filter((p) => p.respondeu).length}/{doTime.length}</span></button>
    </div>
  );

  return (
    <>
      <Cabeca ey="Diagnóstico da Excelência" t1="Diagnóstico." t2="Onde o seu motor trava."
        sub="63 afirmações, 9 por engrenagem. Você responde, o time responde, e a distância entre as duas visões aparece. Refaça a cada trimestre." />
      {abas}
      {erro && <div className="aviso al" role="alert">{erro}</div>}
      {aba === "responder" && <Questionario aoConcluir={() => { setAba("resultado"); void carregar(); }} />}
      {aba === "time" && <QuemJaRespondeu lista={doTime} minimo={r?.time.minimo ?? 3} />}
      {aba === "resultado" && r && (r.gestor ? <Resultado r={r} /> : (
        <section className="card"><div className="card-c" style={{ padding: 28, display: "grid", gap: 12, justifyItems: "start" }}>
          <h3 style={{ font: "700 18px var(--txt)", color: "var(--titulo)" }}>Você ainda não respondeu.</h3>
          <p style={{ color: "var(--suave)" }}>Leva uns 12 minutos. Cada resposta fica salva, então dá para parar e voltar.</p>
          <button className="bt" onClick={() => setAba("responder")}>Começar o diagnóstico</button>
        </div></section>
      ))}
    </>
  );
}

function Resultado({ r }: { r: ResultadoDaApi }) {
  const g = r.gestor!;
  const pos = Math.min(98, Math.max(2, g.geral));
  const ordem = ENGRENAGENS.slice().sort((a, b) => g.resultado[a.chave] - g.resultado[b.chave]);
  const t = r.time.resultado;
  return (
    <div className="g g-12" style={{ alignItems: "start" }}>
      <section className="card"><div className="card-c" style={{ display: "grid", gap: 16, paddingTop: 22 }}>
        <span className="tag" style={{ justifySelf: "start" }}>Respondido em {dataBR(g.data)}</span>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <b style={{ font: "800 44px var(--txt)", letterSpacing: "-.045em", color: "var(--titulo)" }}>{g.geral}%</b>
          <span className="chip pr">Faixa {g.faixa}</span>
        </div>
        <div>
          <div className="regua">{FAIXAS.map((f) => <div key={f.nome} className={g.geral >= f.min && g.geral <= f.max ? "on" : ""} />)}<span className="mk" style={{ left: pos + "%" }}>{g.geral}%</span></div>
          <div className="regua-l">{FAIXAS.map((f) => <span key={f.nome}>{f.nome}</span>)}</div>
        </div>
        <p style={{ fontSize: 14.5, color: "var(--suave)" }}>
          O foco do trimestre é <b style={{ color: "var(--titulo)" }}>{ENG[g.foco].nome}</b>, a engrenagem mais fraca. {ENG[g.foco].tese}
        </p>
        {t ? (
          <p className="nota" style={{ marginTop: 0 }}>Média do time: <b className="num">{r.time.geral}%</b>, com {r.time.responderam} respostas.</p>
        ) : (
          <p className="nota" style={{ marginTop: 0 }}>A média do time aparece quando {r.time.minimo} pessoas responderem (hoje: {r.time.responderam}). Assim ninguém deduz a nota de ninguém.</p>
        )}
      </div></section>
      <section className="card">
        <div className="card-h"><div><span className="tag">Da mais fraca para a mais forte</span><h3>Por engrenagem</h3></div></div>
        <div className="card-c tab-w" style={{ paddingTop: 6 }}>
          <table className="tab">
            <thead><tr><th>Engrenagem</th><th style={{ textAlign: "right" }}>Você</th><th style={{ textAlign: "right" }}>Time</th><th style={{ textAlign: "right" }}>Diferença</th><th>Faixa</th></tr></thead>
            <tbody>{ordem.map((e) => {
              const v = g.resultado[e.chave], tv = t?.[e.chave], df = tv === undefined ? null : v - tv;
              return (
                <tr key={e.chave}>
                  <td><span className="pessoa"><i style={{ width: 9, height: 9, borderRadius: 3, background: e.cor }} />{e.nome}{e.chave === g.foco && <span className="chip pr">foco</span>}</span></td>
                  <td className="num" style={{ textAlign: "right" }}>{v}%</td>
                  <td className="num" style={{ textAlign: "right" }}>{tv === undefined ? "—" : tv + "%"}</td>
                  <td className="num" style={{ textAlign: "right", fontWeight: 700, color: df !== null && Math.abs(df) >= 8 ? "var(--al-t)" : "var(--mudo)" }}>{df === null ? "—" : (df > 0 ? "+" : "") + df}</td>
                  <td><span className="chip">{faixaDe(v).nome}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
          {r.distancia && Math.abs(r.distancia.diferenca) >= 8 && (
            <p className="nota">A maior distância está em <b>{ENG[r.distancia.engrenagem].nome}</b>: você vê {r.distancia.diferenca > 0 ? "melhor" : "pior"} do que o time vive. Leve para a reunião.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function QuemJaRespondeu({ lista, minimo }: { lista: QuemRespondeu; minimo: number }) {
  async function copiarConvite() {
    const texto = "Oi! Responda o Diagnóstico da Excelência pelo seu link do time (aquele que te mandei). Leva uns 12 minutos e ninguém vê a sua nota individual.";
    try { await navigator.clipboard.writeText(texto); } catch { window.prompt("Copie o convite:", texto); }
  }
  return (
    <section className="card">
      <div className="card-h"><div><h3>Respostas do time</h3><span className="sub">Cada pessoa responde pelo link pessoal. Você vê só quem já respondeu, nunca a nota de ninguém. A média aparece com {minimo} respostas.</span></div>
        <button className="bt sec pq" onClick={copiarConvite}>Copiar convite</button></div>
      <div className="card-c">
        {lista.length === 0 && <div className="vazio">Ninguém no time ainda. Adicione pessoas na tela Time.</div>}
        {lista.map((p) => (
          <div className="linha" key={p.id}><div className="t"><b>{p.nome}</b></div>{p.respondeu ? <span className="chip ok">respondeu</span> : <span className="chip al">pendente</span>}</div>
        ))}
      </div>
    </section>
  );
}
