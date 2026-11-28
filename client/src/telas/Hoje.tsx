import type { Eu } from "../api";
import { MarcaCloone } from "../componentes/Icone";

/** O que a pessoa do time vê no celular. A rotina dela chega no passo 3 do plano. */
export function Hoje({ eu, aoSair }: { eu: Extract<Eu, { tipo: "pessoa" }>; aoSair: () => void }) {
  const primeiro = eu.pessoa.nome.split(" ")[0];
  return (
    <div className="membro" style={{ position: "static", minHeight: "100vh" }}>
      <div className="cel" style={{ minHeight: "100vh" }}>
        <div className="cel-c">
          <span className="topo-m"><MarcaCloone /><b>{eu.time.nome}</b></span>
          <div>
            <span style={{ fontSize: 12, color: "var(--mudo)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>
              {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}
            </span>
            <h1>Oi, {primeiro}</h1>
          </div>
          <div className="tarefa"><div className="t"><b>Você está no time de {eu.gestora}.</b><span>Sua rotina e suas ações aparecem aqui assim que ela combinar a primeira.</span></div></div>
          <p className="nota">Guarde este link: ele é só seu. Se trocar de celular, peça um novo para {eu.gestora}.</p>
          <button className="bt fan" onClick={aoSair}>Sair deste aparelho</button>
        </div>
      </div>
    </div>
  );
}
