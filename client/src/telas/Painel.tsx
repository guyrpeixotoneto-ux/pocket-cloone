import { useEffect, useState } from "react";
import { ENGRENAGENS, type ChaveEngrenagem, type Resultado } from "@shared/motor";
import { api, type Acao, type Hoje, type Semana } from "../api";
import { ChipDoPrazo } from "./Acoes";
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

const ESTADO_CHIP: Record<string, [string, string]> = { feito: ["ok", "feito"], falta: ["mal", "não feito"], pendente: ["", "pendente"] };

/** A rotina de hoje e a aderência da semana, no Painel. */
function RotinaNoPainel() {
  const [h, setH] = useState<Hoje | null>(null);
  const [sem, setSem] = useState<Semana | null>(null);
  useEffect(() => {
    api<Hoje>("/api/rotina/hoje").then(setH).catch(() => undefined);
    api<Semana>("/api/rotina/semana").then(setSem).catch(() => undefined);
  }, []);
  if (!h || !sem) return null;
  if (sem.linhas.length === 0) {
    return (
      <section className="card"><div className="card-c" style={{ display: "flex", gap: 16, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", paddingTop: 20 }}>
        <div><h3 style={{ font: "700 18px var(--txt)", color: "var(--titulo)" }}>Nenhum combinado ainda.</h3><p style={{ color: "var(--suave)" }}>A rotina é a primeira engrenagem. Combine 3 coisas com o time, cada uma com dia, dono e prova.</p></div>
        <a className="bt" href="#rotina">Combinar a primeira rotina</a>
      </div></section>
    );
  }
  const faltas = sem.linhas.reduce((n, l) => n + l.faltas, 0);
  return (
    <div className="g g-21">
      <section className="card">
        <div className="card-h"><h3>Rotina de hoje</h3><a className="lnk" href="#rotina">Ver a semana</a></div>
        <div className="card-c" style={{ paddingTop: 6 }}>
          {h.itens.length === 0 && <div className="vazio">Nenhum combinado para hoje.</div>}
          {h.itens.map((i) => {
            const [cls, txt] = ESTADO_CHIP[i.estado] ?? ["", i.estado];
            return <div className="linha" key={i.id}><div className="t"><b>{i.nome}</b><span>{i.donoNome?.split(" ")[0]} · até {i.horario} · {i.prova === "foto" ? "com foto" : "com um toque"}</span></div><span className={"chip " + cls}>{txt}</span></div>;
          })}
        </div>
      </section>
      <div className="g" style={{ gap: 16 }}>
        <div className="card kpi"><span className="rot">Aderência da semana</span><span className="v num">{sem.aderencia === null ? "—" : sem.aderencia + "%"}</span><span className="d">O ritmo do livro é 80%</span></div>
        <div className="card kpi"><span className="rot">Não feitos na semana</span><span className="v num">{faltas}</span><span className="d">Entram na pauta da reunião</span></div>
      </div>
    </div>
  );
}

/** Ações vencidas ou vencendo, no Painel. */
function AcoesNoPainel() {
  const [lista, setLista] = useState<Acao[] | null>(null);
  useEffect(() => { api<Acao[]>("/api/acoes?filtro=atencao").then(setLista).catch(() => setLista([])); }, []);
  if (!lista || lista.length === 0) return null;
  return (
    <section className="card">
      <div className="card-h"><h3>Ações que pedem atenção</h3><a className="lnk" href="#acoes">Ver todas</a></div>
      <div className="card-c" style={{ paddingTop: 6 }}>
        {lista.map((a) => <div className="linha" key={a.id}><div className="t"><b>{a.titulo}</b><span>{a.donoNome.split(" ")[0]} · prova: {a.provaCombinada}</span></div><ChipDoPrazo a={a} /></div>)}
      </div>
    </section>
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
        <RotinaNoPainel />
        <AcoesNoPainel />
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
      <RotinaNoPainel />
      <AcoesNoPainel />
    </>
  );
}
