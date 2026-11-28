import { useEffect, useState, type FormEvent } from "react";
import { NOMES_DOS_DIAS, somarDias } from "@shared/datas";
import { api, ErroDaApi, type Estado, type PessoaDoTime, type Semana } from "../api";
import { Cabeca } from "../componentes/Moldura";
import { Icone } from "../componentes/Icone";
import { NovaAcao, type RascunhoDeAcao } from "../componentes/ModaisDeAcao";

const dm = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const ROTULO: Record<Estado, string> = { feito: "feito", falta: "não feito", pendente: "pendente", futuro: "ainda não chegou", nao_se_aplica: "não é deste dia" };

export function Rotina() {
  const [segunda, setSegunda] = useState<string | null>(null);
  const [s, setS] = useState<Semana | null>(null);
  const [pessoas, setPessoas] = useState<PessoaDoTime[]>([]);
  const [novo, setNovo] = useState(false);
  const [rascunho, setRascunho] = useState<RascunhoDeAcao | null>(null);
  const [erro, setErro] = useState("");

  async function carregar(seg = segunda) {
    try {
      const sem = await api<Semana>("/api/rotina/semana" + (seg ? `?segunda=${seg}` : ""));
      setS(sem);
      setSegunda(sem.segunda);
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }
  useEffect(() => {
    void carregar();
    api<PessoaDoTime[]>("/api/time/pessoas").then((l) => setPessoas(l.filter((p) => p.ativa))).catch(() => undefined);
  }, []);

  /** A gestora alterna o dia: vazio → feito → não feito → vazio. */
  async function alternar(combinadoId: number, dia: string, estado: Estado) {
    setErro("");
    try {
      if (estado === "feito") await api("/api/execucoes", { method: "PUT", json: { combinadoId, dia, feito: false } });
      else if (estado === "falta" && s!.linhas.find((l) => l.combinadoId === combinadoId)!.combinado.prova === "toque") {
        await api(`/api/execucoes?combinadoId=${combinadoId}&dia=${dia}`, { method: "DELETE" });
      } else await api("/api/execucoes", { method: "PUT", json: { combinadoId, dia, feito: true } });
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  const totalFaltas = s?.linhas.reduce((n, l) => n + l.faltas, 0) ?? 0;
  const ehEstaSemana = s && s.segunda <= s.hoje && s.hoje <= somarDias(s.segunda, 6);

  return (
    <>
      <Cabeca ey={s ? `Semana de ${dm(s.segunda)} a ${dm(somarDias(s.segunda, 6))}` : "Rotina"} t1="Rotina." t2="O certo, todo dia, sem depender da memória."
        sub="Cada combinado tem dia, dono, horário e prova. O time marca no celular; você só acompanha."
        acoes={<button className="bt" onClick={() => setNovo(true)} disabled={pessoas.length === 0}><Icone nome="rotina" pequeno />Novo combinado</button>} />
      {erro && <div className="aviso al" role="alert">{erro}</div>}

      {s && (
        <div className="g g-4">
          <div className="card kpi"><span className="rot">Aderência da semana</span><span className="v num">{s.aderencia === null ? "—" : s.aderencia + "%"}</span><span className="d">Feitos com prova sobre os devidos até agora</span></div>
          <div className="card kpi"><span className="rot">Combinados ativos</span><span className="v num">{s.linhas.length}</span><span className="d">{new Set(s.linhas.map((l) => l.donoId)).size} pessoas com rotina</span></div>
          <div className="card kpi"><span className="rot">Não feitos na semana</span><span className="v num">{totalFaltas}</span><span className="d">Vão para a pauta da reunião</span></div>
          <div className="card kpi"><span className="rot">Ritmo</span><span className="v num">80%</span><span className="d">Abaixo disso, a rotina ainda depende de você</span></div>
        </div>
      )}

      <section className="card">
        <div className="card-h">
          <div><h3>A semana</h3><span className="sub">Toque num dia para registrar: feito, não feito ou limpar.</span></div>
          <div className="acoes-cab">
            <button className="bt sec pq" onClick={() => segunda && carregar(somarDias(segunda, -7))}>Semana anterior</button>
            {!ehEstaSemana && <button className="bt sec pq" onClick={() => carregar(null)}>Esta semana</button>}
            {!ehEstaSemana && segunda && <button className="bt sec pq" onClick={() => carregar(somarDias(segunda, 7))}>Próxima</button>}
          </div>
        </div>
        <div className="card-c tab-w">
          {s && s.linhas.length === 0 ? (
            <div className="vazio">
              {pessoas.length === 0 ? "Adicione pessoas na tela Time para combinar a primeira rotina." : "Nenhum combinado ainda. Comece com 3: rotina pequena que acontece vale mais que rotina grande que fica no papel."}
            </div>
          ) : (
            <table className="tab">
              <thead><tr><th>Combinado</th><th>Dono</th><th>Prova</th>
                {s?.dias.map((d, i) => <th key={d} className={"d" + (d === s.hoje ? " hoje" : "")}>{NOMES_DOS_DIAS[i]}<div>{dm(d)}</div></th>)}
                <th>Semana</th></tr></thead>
              <tbody>
                {s?.linhas.map((l) => (
                  <tr key={l.combinadoId}>
                    <td><b style={{ fontWeight: 600 }}>{l.combinado.nome}</b><div style={{ fontSize: 12, color: "var(--mudo)" }}>até {l.combinado.horario}</div></td>
                    <td><span className="pessoa">{l.combinado.donoNome?.split(" ")[0]}</span></td>
                    <td><span className="chip">{l.combinado.prova === "foto" ? "foto" : "toque"}</span></td>
                    {l.estados.map((e, i) => {
                      const d = s.dias[i];
                      const cls = "d" + (d === s.hoje ? " hoje" : "");
                      if (e === "nao_se_aplica") return <td key={d} className={cls}><span className="ck nao" aria-label={ROTULO[e]} /></td>;
                      if (e === "futuro") return <td key={d} className={cls}><span className="ck fut" aria-label={ROTULO[e]} /></td>;
                      const foto = l.provas[d];
                      return (
                        <td key={d} className={cls}>
                          <button className={"ck " + (e === "feito" ? "ok" : e === "falta" ? "falta" : "")} onClick={() => alternar(l.combinadoId, d, e)}
                            aria-label={`${l.combinado.nome}, ${NOMES_DOS_DIAS[i]}: ${ROTULO[e]}`} title={ROTULO[e]}>
                            {e === "falta" ? <Icone nome="x" pequeno /> : <svg className="i s" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>}
                          </button>
                          {foto && <a href={foto} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: 10.5, marginTop: 2 }}>foto</a>}
                        </td>
                      );
                    })}
                    <td className="num" style={{ whiteSpace: "nowrap" }}>
                      {l.aderencia === null ? "—" : <><span className="mini-bar"><i style={{ width: l.aderencia + "%", background: l.aderencia < 80 ? "var(--al)" : "var(--ok)" }} /></span> {l.aderencia}%</>}
                      {l.faltas > 0 && (
                        <div><button className="lnk" style={{ fontSize: 12, marginTop: 4 }} onClick={() => setRascunho({ titulo: `Descobrir por que "${l.combinado.nome}" não acontece`, donoId: l.donoId, origem: "rotina", origemRef: `combinado:${l.combinadoId}`, provaCombinada: "Causa anotada e o combinado feito na semana seguinte" })}>Virar ação</button></div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      <p className="nota" style={{ marginTop: -8 }}>Combinado que pede foto só fica feito com a foto, que a pessoa manda pelo celular. Você pode registrar "não feito" em qualquer um.</p>

      {rascunho && <NovaAcao rascunho={rascunho} aoFechar={() => setRascunho(null)} aoCriar={() => { setRascunho(null); location.hash = "acoes"; }} />}
      {novo && <NovoCombinado pessoas={pessoas} aoFechar={() => setNovo(false)} aoSalvar={() => { setNovo(false); void carregar(); }} />}
    </>
  );
}

function NovoCombinado({ pessoas, aoFechar, aoSalvar }: { pessoas: PessoaDoTime[]; aoFechar: () => void; aoSalvar: () => void }) {
  const [dias, setDias] = useState([1, 2, 3, 4, 5]);
  const [prova, setProva] = useState<"toque" | "foto">("toque");
  const [erro, setErro] = useState("");

  async function salvar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    try {
      await api("/api/combinados", { method: "POST", json: { nome: f.get("nome"), donoId: Number(f.get("donoId")), horario: f.get("horario"), dias, prova } });
      aoSalvar();
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="dlg" role="dialog" aria-modal="true" aria-labelledby="titulo-combinado">
        <div className="dlg-h"><div><h2 id="titulo-combinado">Novo combinado</h2><p>Dia, dono e prova. Sem isso, é só intenção.</p></div>
          <button className="ib" onClick={aoFechar} aria-label="Fechar"><Icone nome="x" pequeno /></button></div>
        <form className="dlg-c" onSubmit={salvar}>
          <label className="lb">O que precisa acontecer<input className="in" name="nome" required minLength={3} placeholder="Ex.: Conferir a validade da vitrine" autoFocus /></label>
          <div className="g g-2" style={{ gap: 12 }}>
            <label className="lb">Dono<select className="in" name="donoId" required>{pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
            <label className="lb">Até que horas<input className="in" name="horario" type="time" required defaultValue="09:00" /></label>
          </div>
          <div className="lb">Em que dias
            <div className="opcoes">{NOMES_DOS_DIAS.map((n, i) => (
              <button type="button" key={n} className={"op" + (dias.includes(i + 1) ? " on" : "")} aria-pressed={dias.includes(i + 1)}
                onClick={() => setDias(dias.includes(i + 1) ? dias.filter((d) => d !== i + 1) : [...dias, i + 1])}>{n}</button>
            ))}</div>
          </div>
          <div className="lb">Prova
            <div className="opcoes">
              <button type="button" className={"op" + (prova === "toque" ? " on" : "")} aria-pressed={prova === "toque"} onClick={() => setProva("toque")}>Um toque</button>
              <button type="button" className={"op" + (prova === "foto" ? " on" : "")} aria-pressed={prova === "foto"} onClick={() => setProva("foto")}>Foto</button>
            </div>
          </div>
          {erro && <div className="aviso al" role="alert">{erro}</div>}
          <div className="dlg-p" style={{ padding: 0 }}><button type="button" className="bt sec" onClick={aoFechar}>Cancelar</button><button className="bt" type="submit">Criar combinado</button></div>
        </form>
      </div>
    </div>
  );
}
