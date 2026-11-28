import { useState } from "react";
import { ENGRENAGENS, faixaDe, geral, maisFraca, resultadoDoDiagnostico, type Resultado } from "@shared/motor";
import { AFIRMACOES, ENG, ESCALA, MANCHETES } from "../conteudo";
import { Cabeca } from "../componentes/Moldura";
import { Icone } from "../componentes/Icone";

/** As 63 afirmações do livro. Por enquanto o resultado fica só na tela; gravar no banco é o passo 2 do plano. */
export function Diagnostico() {
  const [notas, setNotas] = useState<number[]>([]);
  const i = notas.length;
  if (i >= AFIRMACOES.length) {
    const r = resultadoDoDiagnostico(AFIRMACOES.map((a, k) => ({ engrenagem: a.engrenagem, nota: notas[k] }))) as Resultado;
    const g = geral(r), fr = maisFraca(r);
    return (
      <>
        <Cabeca ey="Diagnóstico da Excelência" t1="Seu resultado." t2={`${g}% · ${faixaDe(g).nome}.`} sub={`A engrenagem mais fraca é ${ENG[fr].nome}. Ela vira o foco do trimestre.`}
          acoes={<button className="bt sec" onClick={() => setNotas([])}>Responder de novo</button>} />
        <section className="card"><div className="card-c tab-w" style={{ paddingTop: 20 }}>
          <table className="tab"><thead><tr><th>Engrenagem</th><th style={{ textAlign: "right" }}>Resultado</th><th>Faixa</th></tr></thead>
            <tbody>{ENGRENAGENS.slice().sort((a, b) => r[a.chave] - r[b.chave]).map((e) => (
              <tr key={e.chave}><td><span className="pessoa"><i style={{ width: 9, height: 9, borderRadius: 3, background: e.cor }} />{e.nome}{e.chave === fr && <span className="chip pr">foco</span>}</span></td>
                <td className="num" style={{ textAlign: "right" }}>{r[e.chave]}%</td><td>{faixaDe(r[e.chave]).nome}</td></tr>
            ))}</tbody></table>
        </div></section>
      </>
    );
  }
  const a = AFIRMACOES[i], e = ENG[a.engrenagem];
  return (
    <>
      <Cabeca ey="Diagnóstico da Excelência" t1="Diagnóstico." t2="Onde o seu motor trava." sub="63 afirmações, 9 por engrenagem. Pense numa terça-feira comum, sem você por perto." />
      <section className="card"><div className="card-c" style={{ padding: "26px 20px" }}><div className="quest">
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--mudo)" }}><span>Afirmação <b>{i + 1}</b> de 63</span><span>{Math.round((i / 63) * 100)}%</span></div>
          <div className="prog"><i style={{ width: `${(i / 63) * 100}%` }} /></div>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          <span className="chip" style={{ justifySelf: "start", background: e.cor, color: "#fff", borderColor: "transparent" }}>Engrenagem {e.ordem} · {e.nome}</span>
          <p style={{ fontSize: 13, color: "var(--mudo)" }}>{MANCHETES[a.engrenagem]}</p>
        </div>
        <p className="afirm">{a.texto}</p>
        <div className="escala">
          {ESCALA.map((rotulo, j) => (
            <button key={rotulo} onClick={() => setNotas([...notas, j + 1])}><b>{j + 1}</b><span>{rotulo}</span></button>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <button className="bt fan" disabled={i === 0} onClick={() => setNotas(notas.slice(0, -1))}><Icone nome="volta" pequeno />Anterior</button>
        </div>
      </div></div></section>
    </>
  );
}
