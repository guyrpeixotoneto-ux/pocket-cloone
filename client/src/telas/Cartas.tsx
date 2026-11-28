import { useState } from "react";
import { ENGRENAGENS, type ChaveEngrenagem } from "@shared/motor";
import { CARTAS, MISSOES, ENG, type Carta } from "../conteudo";
import { Cabeca } from "../componentes/Moldura";
import { CartaFisica, MissaoFisica } from "../componentes/CartaFisica";
import { Icone } from "../componentes/Icone";
import { NovaAcao, type RascunhoDeAcao } from "../componentes/ModaisDeAcao";

export function Cartas() {
  const [aba, setAba] = useState<"cartas" | "missoes">("cartas");
  const [filtro, setFiltro] = useState<ChaveEngrenagem | "todas">("todas");
  const [aberta, setAberta] = useState<Carta | null>(null);
  const [rascunho, setRascunho] = useState<RascunhoDeAcao | null>(null);
  const lista = CARTAS.filter((c) => filtro === "todas" || c.engrenagem === filtro);
  return (
    <>
      <Cabeca ey="Baralho do Motor · edição 2" t1="Cartas." t2="A conversa que abre a ação."
        sub="56 cartas, 8 por engrenagem, e 7 missões de duas semanas. A carta abre a conversa na reunião; a missão fecha com dono, prazo e prova." />
      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === "cartas"} onClick={() => setAba("cartas")}>Cartas <span>56</span></button>
        <button role="tab" aria-selected={aba === "missoes"} onClick={() => setAba("missoes")}>Missões <span>7</span></button>
      </div>
      {aba === "missoes" ? (
        <div className="missoes">{MISSOES.map((m) => <MissaoFisica key={m.n} missao={m} />)}</div>
      ) : (
        <>
          <div className="pilulas">
            <span className="pl-rot">Engrenagem</span>
            <button className={"fil" + (filtro === "todas" ? " on" : "")} onClick={() => setFiltro("todas")}>Todas</button>
            {ENGRENAGENS.map((e) => <button key={e.chave} className={"fil" + (filtro === e.chave ? " on" : "")} onClick={() => setFiltro(e.chave)}>{e.nome}</button>)}
          </div>
          <div className="baralho">
            {lista.map((c) => <button key={c.id} className="cf-bt" onClick={() => setAberta(c)} aria-label={`${ENG[c.engrenagem as ChaveEngrenagem].nome} ${c.n}: ${c.pergunta}`}><CartaFisica carta={c} /></button>)}
          </div>
        </>
      )}
      {aberta && (
        <div className="ov" onClick={(ev) => ev.target === ev.currentTarget && setAberta(null)}>
          <div className="dlg xl" role="dialog" aria-modal="true">
            <div className="dlg-h"><div><span className="tag">{ENG[aberta.engrenagem as ChaveEngrenagem].nome} {aberta.n}</span><h2>{aberta.titulo}</h2></div>
              <button className="ib" onClick={() => setAberta(null)} aria-label="Fechar"><Icone nome="x" pequeno /></button></div>
            <div className="dlg-c carta-dlg">
              <div className="cd-f"><CartaFisica carta={aberta} /></div>
              <div className="cd-v">
                <div className="bloco"><h4>Por que isso importa</h4><p>{aberta.porque}</p></div>
                <div className="bloco"><h4>Como aplicar hoje</h4><ul className="lista-c">{aberta.comoAplicar.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className="bloco"><h4>Erro comum</h4><p>{aberta.erroComum}</p></div>
              </div>
            </div>
            <div className="dlg-p">
              <button className="bt" onClick={() => { setRascunho({ titulo: aberta.comoAplicar[0], origem: "carta", origemRef: `carta:${aberta.id}` }); setAberta(null); }}>Transformar em ação</button>
            </div>
          </div>
        </div>
      )}
      {rascunho && <NovaAcao rascunho={rascunho} aoFechar={() => setRascunho(null)} aoCriar={() => { setRascunho(null); location.hash = "acoes"; }} />}
    </>
  );
}
