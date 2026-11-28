import { useEffect, useState } from "react";
import { ENGRENAGENS, type ChaveEngrenagem, type Resultado } from "@shared/motor";
import { api } from "../api";
import { ENG } from "../conteudo";
import { Cabeca } from "../componentes/Moldura";
import type { ResultadoDaApi } from "./Diagnostico";

function Anel({ p }: { p: number }) {
  const r = 72, c = 2 * Math.PI * r;
  return (
    <svg width="168" height="168" viewBox="0 0 168 168">
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--nevoa2)" strokeWidth="13" />
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--roxo)" strokeWidth="13" strokeLinecap="round" strokeDasharray={c.toFixed(1)} strokeDashoffset={(c * (1 - p / 100)).toFixed(1)} />
    </svg>
  );
}

function maisForte(r: Resultado): ChaveEngrenagem {
  return ENGRENAGENS.reduce((m, e) => (r[e.chave] > r[m] ? e.chave : m), ENGRENAGENS[0].chave);
}

export function Painel({ nome }: { nome: string }) {
  const [r, setR] = useState<ResultadoDaApi | null | "carregando">("carregando");
  const [vista, setVista] = useState<"gestor" | "comparar">("gestor");
  useEffect(() => { api<ResultadoDaApi>("/api/diagnosticos/resultado").then(setR).catch(() => setR(null)); }, []);

  const cab = <Cabeca ey="Seu motor" t1={`Olá, ${nome.split(" ")[0]}.`} t2="Seu motor nesta semana." />;
  if (r === "carregando") return <>{cab}<div className="vazio">Carregando…</div></>;
  if (!r?.gestor) {
    return (
      <>
        {cab}
        <section className="faixa-esc">
          <div>
            <span className="ey">Missão 1 · O Espelho</span>
            <h3>Comece pelo diagnóstico. Ele mostra onde o seu motor trava.</h3>
            <p>63 afirmações, cerca de 12 minutos. Depois, o time responde pelo link, e você vê onde a sua visão e a dele se afastam.</p>
          </div>
          <a className="bt cl" href="#diagnostico">Fazer o diagnóstico</a>
        </section>
      </>
    );
  }

  const g = r.gestor, t = r.time.resultado, fr = g.foco, fo = maisForte(g.resultado), dist = r.distancia;
  const comparar = vista === "comparar" && t;
  return (
    <>
      {cab}
      <section className="faixa-esc">
        <div>
          <span className="ey">Foco do trimestre</span>
          <h3>{ENG[fr].nome} está em {g.resultado[fr]}%. É a sua engrenagem mais fraca.</h3>
          <p>{ENG[fr].tese} A Sequência do livro manda atacar uma engrenagem de cada vez.</p>
        </div>
      </section>
      <section className="card motor-card">
        <div className="card-h">
          <div><span className="tag">Diagnóstico de {new Date(g.data).toLocaleDateString("pt-BR")}</span><h3>Seu motor</h3></div>
          {t && (
            <div className="seg" role="group" aria-label="Visão">
              <button className={vista === "gestor" ? "on" : ""} onClick={() => setVista("gestor")}>Sua visão</button>
              <button className={vista === "comparar" ? "on" : ""} onClick={() => setVista("comparar")}>Comparar com o time</button>
            </div>
          )}
        </div>
        <div className="card-c">
          <div className="motor">
            <div className="anel"><Anel p={g.geral} /><div className="c"><b className="num">{g.geral}%</b><span className="chip pr">{g.faixa}</span></div></div>
            <div className="barras">
              {ENGRENAGENS.map((e) => (
                <div key={e.chave} className={"bl" + (e.chave === fr ? " fraca" : "")}>
                  <span className="nm"><i style={{ background: e.cor }} />{e.nome}</span>
                  <span className="tr">
                    <i style={{ width: g.resultado[e.chave] + "%", background: e.cor }} />
                    {comparar && <i className="time" style={{ width: t[e.chave] + "%", background: e.cor }} />}
                  </span>
                  <span className="vv num">{comparar ? `${g.resultado[e.chave]}% · ${t[e.chave]}%` : `${g.resultado[e.chave]}%`}</span>
                </div>
              ))}
            </div>
          </div>
          {comparar && <p className="nota">Barra cheia: sua visão. Linha fina: a média do time ({r.time.responderam} respostas).</p>}
          <div className="leitura">
            <a className="lm" href="#diagnostico"><span className="rot">Mais fraca</span><b><i style={{ background: ENG[fr].cor }} />{ENG[fr].nome} · {g.resultado[fr]}%</b><span>Foco do trimestre. Comece por aqui.</span></a>
            <a className="lm" href="#diagnostico"><span className="rot">Mais forte</span><b><i style={{ background: ENG[fo].cor }} />{ENG[fo].nome} · {g.resultado[fo]}%</b><span>Proteja o que já funciona.</span></a>
            {dist ? (
              <a className="lm" href="#diagnostico"><span className="rot">Maior distância do time</span><b><i style={{ background: ENG[dist.engrenagem].cor }} />{ENG[dist.engrenagem].nome} · {dist.diferenca > 0 ? "+" : ""}{dist.diferenca} pts</b><span>Você vê {dist.diferenca > 0 ? "melhor" : "pior"} do que o time vive. Leve para a reunião.</span></a>
            ) : (
              <a className="lm" href="#diagnostico"><span className="rot">Visão do time</span><b>{r.time.responderam} de {r.time.minimo} respostas</b><span>A média aparece com {r.time.minimo}. Convide o time a responder.</span></a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
