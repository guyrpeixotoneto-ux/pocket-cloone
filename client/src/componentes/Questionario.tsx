import { useEffect, useState } from "react";
import { api, ErroDaApi } from "../api";
import { AFIRMACOES, ENG, ESCALA, MANCHETES } from "../conteudo";
import { Icone } from "./Icone";

type Meu = { id: number; visao: "gestor" | "time"; total: number; respostas: Record<string, number> };

/**
 * As 63 afirmações, uma por vez. Cada toque já fica salvo no servidor: dá para
 * parar no meio e voltar depois, inclusive em outro aparelho.
 */
export function Questionario({ aoConcluir }: { aoConcluir: () => void }) {
  const [meu, setMeu] = useState<Meu | null>(null);
  const [i, setI] = useState(0);
  const [erro, setErro] = useState("");
  const [concluindo, setConcluindo] = useState(false);

  useEffect(() => {
    api<Meu>("/api/diagnosticos/meu", { method: "POST" })
      .then((m) => {
        setMeu(m);
        const primeiraEmBranco = AFIRMACOES.findIndex((a) => !m.respostas[a.id]);
        setI(primeiraEmBranco < 0 ? AFIRMACOES.length : primeiraEmBranco);
      })
      .catch((e) => setErro(e instanceof ErroDaApi ? e.message : "Sem conexão."));
  }, []);

  if (erro && !meu) return <div className="aviso al">{erro}</div>;
  if (!meu) return <div className="vazio">Carregando…</div>;

  const respondidas = Object.keys(meu.respostas).length;

  async function responder(nota: number) {
    const a = AFIRMACOES[i];
    setErro("");
    setMeu((m) => m && { ...m, respostas: { ...m.respostas, [a.id]: nota } });
    setI((x) => x + 1);
    try {
      await api(`/api/diagnosticos/${meu!.id}/respostas`, { method: "PUT", json: { afirmacaoId: a.id, nota } });
    } catch (e) {
      // Não perde a resposta em silêncio: volta para ela.
      setMeu((m) => { if (!m) return m; const r = { ...m.respostas }; delete r[a.id]; return { ...m, respostas: r }; });
      setI(AFIRMACOES.indexOf(a));
      setErro(e instanceof ErroDaApi ? e.message : "Não salvou. Confira a conexão e toque de novo.");
    }
  }

  async function concluir() {
    setConcluindo(true);
    try {
      await api(`/api/diagnosticos/${meu!.id}/concluir`, { method: "POST" });
      aoConcluir();
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
      setConcluindo(false);
    }
  }

  if (i >= AFIRMACOES.length) {
    return (
      <section className="card"><div className="card-c" style={{ textAlign: "center", padding: "40px 20px", display: "grid", gap: 14, justifyItems: "center" }}>
        <span className="chip ok">{respondidas} de 63</span>
        <h2 style={{ font: "800 26px var(--txt)", color: "var(--titulo)", letterSpacing: "-.03em" }}>Tudo respondido.</h2>
        <p style={{ color: "var(--suave)", maxWidth: "46ch" }}>
          {meu.visao === "gestor" ? "Concluir calcula o seu resultado por engrenagem e define o foco do trimestre." : "Sua resposta entra na média do time. Ninguém vê a sua nota individual."}
        </p>
        {erro && <div className="aviso al" role="alert">{erro}</div>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          <button className="bt" onClick={concluir} disabled={concluindo || respondidas < 63}>{concluindo ? "Concluindo…" : "Concluir o diagnóstico"}</button>
          <button className="bt fan" onClick={() => setI(AFIRMACOES.length - 1)}>Revisar a última</button>
        </div>
      </div></section>
    );
  }

  const a = AFIRMACOES[i], e = ENG[a.engrenagem], nota = meu.respostas[a.id];
  return (
    <section className="card"><div className="card-c" style={{ padding: "26px 20px" }}><div className="quest">
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--mudo)" }}>
          <span>Afirmação <b style={{ color: "var(--tinta)" }}>{i + 1}</b> de 63</span><span>{respondidas} respondidas · salvas</span>
        </div>
        <div className="prog"><i style={{ width: `${(respondidas / 63) * 100}%` }} /></div>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        <span className="chip" style={{ justifySelf: "start", background: e.cor, color: "#fff", borderColor: "transparent" }}>Engrenagem {e.ordem} · {e.nome}</span>
        <p style={{ fontSize: 13, color: "var(--mudo)" }}>{MANCHETES[a.engrenagem]}</p>
      </div>
      <p className="afirm">{a.texto}</p>
      <div className="escala">
        {ESCALA.map((rotulo, j) => (
          <button key={rotulo} className={nota === j + 1 ? "on" : ""} onClick={() => responder(j + 1)}><b>{j + 1}</b><span>{rotulo}</span></button>
        ))}
      </div>
      {erro && <div className="aviso al" role="alert">{erro}</div>}
      <p style={{ fontSize: 12.5, color: "var(--mudo)", background: "var(--nevoa)", borderRadius: 10, padding: "10px 12px" }}>
        Pense numa terça-feira comum, sem {meu.visao === "gestor" ? "você" : "a gestão"} por perto. Responda o que acontece, não o que deveria acontecer.
      </p>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <button className="bt fan" disabled={i === 0} onClick={() => setI(i - 1)}><Icone nome="volta" pequeno />Anterior</button>
        {nota && <button className="bt fan" onClick={() => setI(i + 1)}>Próxima</button>}
      </div>
    </div></div></section>
  );
}
