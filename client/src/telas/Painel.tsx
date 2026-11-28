import { ENGRENAGENS, faixaDe, geral, maisFraca, maiorDistancia, type Resultado } from "@shared/motor";
import { ENG } from "../conteudo";
import { Cabeca } from "../componentes/Moldura";

// Dados de exemplo até o diagnóstico vir do banco (passo 2 do docs/PLANO.md).
const EXEMPLO_GESTOR: Resultado = { rotina: 52, equipe: 58, cliente: 47, acoes: 31, padrao: 39, auditoria: 42, meta: 55 };
const EXEMPLO_TIME: Resultado = { rotina: 44, equipe: 50, cliente: 52, acoes: 28, padrao: 33, auditoria: 40, meta: 47 };

function Anel({ p }: { p: number }) {
  const r = 72, c = 2 * Math.PI * r;
  return (
    <svg width="168" height="168" viewBox="0 0 168 168">
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--nevoa2)" strokeWidth="13" />
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--roxo)" strokeWidth="13" strokeLinecap="round" strokeDasharray={c.toFixed(1)} strokeDashoffset={(c * (1 - p / 100)).toFixed(1)} />
    </svg>
  );
}

export function Painel({ nome }: { nome: string }) {
  const g = geral(EXEMPLO_GESTOR), fr = maisFraca(EXEMPLO_GESTOR), dist = maiorDistancia(EXEMPLO_GESTOR, EXEMPLO_TIME);
  return (
    <>
      <Cabeca ey="Ciclo 1 · semana 3 de 13" t1={`Bom dia, ${nome.split(" ")[0]}.`} t2="Seu motor nesta semana." sub="Dados de exemplo. O painel completo está no protótipo, em docs/prototipo/." />
      <section className="faixa-esc">
        <div>
          <span className="ey">Foco do trimestre</span>
          <h3>{ENG[fr].nome} está em {EXEMPLO_GESTOR[fr]}%. É a sua engrenagem mais fraca.</h3>
          <p>{ENG[fr].tese} A Sequência do livro manda atacar uma engrenagem de cada vez.</p>
        </div>
      </section>
      <section className="card motor-card">
        <div className="card-h"><div><span className="tag">Diagnóstico de exemplo</span><h3>Seu motor</h3></div></div>
        <div className="card-c">
          <div className="motor">
            <div className="anel"><Anel p={g} /><div className="c"><b className="num">{g}%</b><span className="chip pr">{faixaDe(g).nome}</span></div></div>
            <div className="barras">
              {ENGRENAGENS.map((e) => (
                <div key={e.chave} className={"bl" + (e.chave === fr ? " fraca" : "")}>
                  <span className="nm"><i style={{ background: e.cor }} />{e.nome}</span>
                  <span className="tr"><i style={{ width: EXEMPLO_GESTOR[e.chave] + "%", background: e.cor }} /></span>
                  <span className="vv num">{EXEMPLO_GESTOR[e.chave]}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="leitura">
            <a className="lm" href="#diagnostico"><span className="rot">Mais fraca</span><b><i style={{ background: ENG[fr].cor }} />{ENG[fr].nome} · {EXEMPLO_GESTOR[fr]}%</b><span>Foco do trimestre.</span></a>
            <a className="lm" href="#diagnostico"><span className="rot">Média geral</span><b>{g}% · {faixaDe(g).nome}</b><span>Refaça no fim do ciclo.</span></a>
            <a className="lm" href="#diagnostico"><span className="rot">Maior distância do time</span><b><i style={{ background: ENG[dist.engrenagem].cor }} />{ENG[dist.engrenagem].nome} · {dist.diferenca > 0 ? "+" : ""}{dist.diferenca} pts</b><span>Leve para a reunião.</span></a>
          </div>
        </div>
      </section>
    </>
  );
}
