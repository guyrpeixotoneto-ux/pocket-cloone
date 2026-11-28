import type { ReactNode } from "react";
import { ROTAS, GRUPOS } from "../rotas";
import { ENG } from "../conteudo";
import type { ChaveEngrenagem } from "@shared/motor";
import { Icone, MarcaCloone } from "./Icone";

export function Moldura({ atual, children }: { atual: string; children: ReactNode }) {
  const grupos = Object.keys(GRUPOS) as (keyof typeof GRUPOS)[];
  return (
    <div className="app">
      <aside className="side" aria-label="Menu">
        <a className="topo" href="#painel">
          <MarcaCloone />
          <div><b>Cloone</b><small>Pocket</small></div>
        </a>
        <div id="menu">
          {grupos.map((g) => (
            <div key={g}>
              <div className="grupo">{GRUPOS[g]}</div>
              {ROTAS.filter((r) => r.grupo === g).map((r) => {
                const cor = r.engrenagem ? ENG[r.engrenagem as ChaveEngrenagem].cor : undefined;
                return (
                  <a key={r.chave} href={"#" + r.chave} className={"nav" + (r.engrenagem ? " eng" : "") + (atual === r.chave ? " on" : "")}
                    style={cor ? ({ "--g": cor } as React.CSSProperties) : undefined} aria-current={atual === r.chave ? "page" : undefined}>
                    <Icone nome={r.engrenagem ?? r.chave} />
                    {r.nome}
                  </a>
                );
              })}
            </div>
          ))}
        </div>
        <div className="eu">
          <span className="ax-av">MS</span>
          <div style={{ minWidth: 0 }}><b>Marina Souza</b><span>Assinatura pessoal</span></div>
        </div>
      </aside>
      <div className="main">
        <nav className="mob" aria-label="Telas">
          {ROTAS.map((r) => <a key={r.chave} className="mob-it" href={"#" + r.chave} aria-current={atual === r.chave ? "page" : undefined}>{r.nome}</a>)}
        </nav>
        <main className="conteudo">{children}</main>
      </div>
    </div>
  );
}

export function Cabeca({ ey, t1, t2, sub, acoes }: { ey: string; t1: string; t2: string; sub?: string; acoes?: ReactNode }) {
  return (
    <div className="cab">
      <div>
        <span className="ey">{ey}</span>
        <h1>{t1} <span>{t2}</span></h1>
        {sub && <p>{sub}</p>}
      </div>
      {acoes && <div className="acoes-cab">{acoes}</div>}
    </div>
  );
}
