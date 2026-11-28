import type { Carta, Missao } from "../conteudo";
import { ENG, ESCURO } from "../conteudo";
import type { ChaveEngrenagem } from "@shared/motor";
import { Icone } from "./Icone";

/** A carta da edição 2, desenhada como o baralho físico (docs/motor-da-excelencia/baralho-fisico no Cloone). */
export function CartaFisica({ carta, usada }: { carta: Carta; usada?: boolean }) {
  const e = carta.engrenagem as ChaveEngrenagem;
  const i = carta.destaque ? carta.pergunta.indexOf(carta.destaque) : -1;
  return (
    <div className="cfw">
      <div className="cf" style={{ "--c": ESCURO[e], "--a": ENG[e].cor } as React.CSSProperties}>
        <div className="alto">
          <div className="esq">
            <Icone nome={e} />
            <div className="num">{carta.n}</div>
            <div className="de">{carta.n} / 8</div>
          </div>
          <div>
            <div className="fx"><h3>{carta.titulo}</h3></div>
            <p className="tx">{carta.texto}</p>
          </div>
        </div>
        <p className="pg">
          {i < 0 ? carta.pergunta : <>{carta.pergunta.slice(0, i)}<em>{carta.destaque}</em>{carta.pergunta.slice(i + carta.destaque.length)}</>}
        </p>
        <div className="im"><img src={carta.imagem} alt="" /></div>
        <div className="rod"><span>Leia no livro · Cap. {carta.capitulo}</span><span>{ENG[e].nome}</span></div>
        {usada && <span className="usada">Usada em reunião</span>}
      </div>
    </div>
  );
}

export function MissaoFisica({ missao, estado }: { missao: Missao; estado?: string }) {
  return (
    <div className="mf">
      <div className="mf-e">
        <span className="ey">Missão {missao.n} / 7</span>
        <img src={missao.imagem} alt="" />
        <b>{missao.nome}</b>
        <span className="dur">{missao.duracao}</span>
      </div>
      <div className="mf-d">
        <h4>{missao.titulo}</h4>
        <p className="tx">{missao.texto}</p>
        <div className="ms"><b>Sua missão · abre {missao.abre}</b><p>{missao.missao}</p></div>
        <ol>{missao.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p className="pv"><b>Prova</b> {missao.prova}</p>
      </div>
      {estado && <span className="mf-st">{estado}</span>}
    </div>
  );
}
