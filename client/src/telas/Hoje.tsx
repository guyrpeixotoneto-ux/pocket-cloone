import { useEffect, useState } from "react";
import { api, type Eu } from "../api";
import { MarcaCloone } from "../componentes/Icone";
import { Questionario } from "../componentes/Questionario";
import { RotinaDeHoje } from "../componentes/RotinaDeHoje";
import { AcoesDaPessoa } from "../componentes/AcoesDaPessoa";

type Situacao = { ultimoConcluidoEm: string | null; respondidasEmAndamento: number };

/** O que a pessoa do time vê no celular: a rotina de hoje e o convite do diagnóstico. */
export function Hoje({ eu, aoSair }: { eu: Extract<Eu, { tipo: "pessoa" }>; aoSair: () => void }) {
  const primeiro = eu.pessoa.nome.split(" ")[0];
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [respondendo, setRespondendo] = useState(false);
  const [acabou, setAcabou] = useState(false);
  const [temRotina, setTemRotina] = useState<boolean | null>(null);

  useEffect(() => { api<Situacao>("/api/diagnosticos/situacao").then(setSituacao).catch(() => setSituacao(null)); }, []);

  return (
    <div className="membro" style={{ position: "static", minHeight: "100vh" }}>
      <div className="cel" style={{ minHeight: "100vh" }}>
        <div className="cel-c">
          <span className="topo-m"><MarcaCloone /><b>{eu.time.nome}</b></span>
          {respondendo ? (
            <>
              <button className="lnk" style={{ justifySelf: "start" }} onClick={() => setRespondendo(false)}>Voltar (suas respostas ficam salvas)</button>
              <Questionario aoConcluir={() => { setRespondendo(false); setAcabou(true); }} />
            </>
          ) : (
            <>
              <div>
                <span style={{ fontSize: 12, color: "var(--mudo)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>
                  {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}
                </span>
                <h1>Oi, {primeiro}</h1>
              </div>
              {acabou && <div className="aviso ok"><b>Obrigado!</b> Sua resposta entrou na média do time. Ninguém vê a sua nota.</div>}
              {situacao && !situacao.ultimoConcluidoEm && !acabou && (
                <div className="tarefa" style={{ borderLeft: "4px solid var(--roxo)" }}>
                  <div className="t">
                    <b>{eu.gestora} pediu a sua visão do time.</b>
                    <span>{situacao.respondidasEmAndamento > 0 ? `Você já respondeu ${situacao.respondidasEmAndamento} de 63.` : "São 63 afirmações, cerca de 12 minutos."} Ninguém vê a sua nota individual.</span>
                  </div>
                  <button className="bt pq" onClick={() => setRespondendo(true)}>{situacao.respondidasEmAndamento > 0 ? "Continuar" : "Responder"}</button>
                </div>
              )}
              <RotinaDeHoje aoCarregar={(n) => setTemRotina(n > 0)} />
              <AcoesDaPessoa />
              {temRotina === false && (
                <div className="tarefa"><div className="t"><b>Nada para você hoje.</b><span>Sua rotina aparece aqui quando {eu.gestora} combinar algo com você.</span></div></div>
              )}
              <p className="nota">Guarde este link: ele é só seu. Se trocar de celular, peça um novo para {eu.gestora}.</p>
              <button className="bt fan" onClick={aoSair}>Sair deste aparelho</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
