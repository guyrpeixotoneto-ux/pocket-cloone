import { useEffect, useState, type FormEvent } from "react";
import { api, ErroDaApi, type Eu, type PessoaDoTime, type TimeDaConta } from "../api";
import { Cabeca } from "../componentes/Moldura";
import { Icone } from "../componentes/Icone";

const CORES = ["#0d9488", "#e11d48", "#ea580c", "#2563eb", "#c026d3", "#0891b2", "#6d28d9"];
const iniciais = (n: string) => n.split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase();

export function Time({ eu, aoTrocarDeTime }: { eu: Extract<Eu, { tipo: "gestor" }>; aoTrocarDeTime: () => void }) {
  const [pessoas, setPessoas] = useState<PessoaDoTime[] | null>(null);
  const [times, setTimes] = useState<TimeDaConta[]>([]);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [novoTime, setNovoTime] = useState(false);

  async function carregar() {
    try {
      const [p, t] = await Promise.all([api<PessoaDoTime[]>("/api/time/pessoas"), api<TimeDaConta[]>("/api/times")]);
      setPessoas(p);
      setTimes(t);
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }
  useEffect(() => { void carregar(); }, []);

  function avisar(t: string) {
    setAviso(t);
    window.setTimeout(() => setAviso(""), 2600);
  }

  async function adicionar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    setErro("");
    try {
      await api("/api/time/pessoas", { method: "POST", json: Object.fromEntries(new FormData(form)) });
      form.reset();
      avisar("Pessoa adicionada. Copie o link e mande no WhatsApp dela.");
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  async function copiar(link: string) {
    const url = location.origin + link;
    try {
      await navigator.clipboard.writeText(url);
      avisar("Link copiado");
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  async function acao(p: PessoaDoTime, tipo: "novo-link" | "sair" | "voltar") {
    try {
      if (tipo === "novo-link") await api(`/api/time/pessoas/${p.id}/novo-link`, { method: "POST" });
      else await api(`/api/time/pessoas/${p.id}`, { method: "PATCH", json: { ativa: tipo === "voltar" } });
      avisar(tipo === "novo-link" ? "Link novo gerado. O antigo parou de funcionar." : tipo === "sair" ? `${p.nome.split(" ")[0]} saiu do time e perdeu o acesso.` : `${p.nome.split(" ")[0]} voltou ao time.`);
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  async function trocarDeTime(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    try {
      await api("/api/times", { method: "POST", json: Object.fromEntries(new FormData(ev.currentTarget)) });
      setNovoTime(false);
      aoTrocarDeTime();
      await carregar();
      avisar("Time novo criado. O histórico do anterior ficou guardado.");
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  const ativas = (pessoas ?? []).filter((p) => p.ativa);
  const fora = (pessoas ?? []).filter((p) => !p.ativa);

  return (
    <>
      <Cabeca ey={`${eu.time?.nome ?? "Sem time"} · ${ativas.length} de 30 pessoas`} t1="Time." t2="Quem gira o motor com você."
        sub="As pessoas que você lidera não pagam nada. Cada uma entra pelo link pessoal, sem senha, e vê só a rotina e as ações dela." />
      {erro && <div className="aviso al" role="alert">{erro}</div>}

      <div className="g g-21" style={{ alignItems: "start" }}>
        <section className="card">
          <div className="card-h"><div><span className="tag">No time</span><h3>Pessoas e links</h3></div></div>
          <div className="card-c" style={{ paddingTop: 6 }}>
            {pessoas === null && <div className="vazio">Carregando…</div>}
            {ativas.map((p, i) => (
              <div className="linha" key={p.id}>
                <span className="av p" style={{ background: p.ehGestor ? "#3B12DE" : CORES[i % CORES.length] }}>{iniciais(p.nome)}</span>
                <div className="t"><b>{p.nome}</b><span>{p.funcao ?? "Sem função"}{p.whatsapp ? ` · ${p.whatsapp}` : ""}</span></div>
                {p.ehGestor ? <span className="chip pr">você</span> : (
                  <>
                    <button className="bt sec pq" onClick={() => copiar(p.link!)}><Icone nome="link" pequeno />Copiar link</button>
                    <button className="bt fan pq" onClick={() => acao(p, "novo-link")} title="O link antigo para de funcionar">Novo link</button>
                    <button className="bt fan pq" onClick={() => acao(p, "sair")}>Tirar do time</button>
                  </>
                )}
              </div>
            ))}
            {fora.length > 0 && <h4 className="sub-t">Fora do time</h4>}
            {fora.map((p) => (
              <div className="linha" key={p.id}>
                <span className="av p" style={{ background: "#9a9cb0" }}>{iniciais(p.nome)}</span>
                <div className="t"><b>{p.nome}</b><span>Sem acesso</span></div>
                <button className="bt fan pq" onClick={() => acao(p, "voltar")}>Trazer de volta</button>
              </div>
            ))}
          </div>
        </section>

        <div className="g" style={{ gap: 16 }}>
          <section className="card">
            <div className="card-h"><div><span className="tag">Adicionar</span><h3>Quem mais está no time?</h3></div></div>
            <form className="card-c" style={{ display: "grid", gap: 12 }} onSubmit={adicionar}>
              <label className="lb">Nome<input className="in" name="nome" required /></label>
              <label className="lb">Função <small>opcional</small><input className="in" name="funcao" placeholder="Ex.: Caixa" /></label>
              <label className="lb">WhatsApp <small>opcional</small><input className="in" name="whatsapp" inputMode="tel" /></label>
              <button className="bt" type="submit">Adicionar e gerar link</button>
            </form>
          </section>
          <section className="card">
            <div className="card-h"><div><span className="tag">Seus times</span><h3>Mudou de equipe?</h3></div></div>
            <div className="card-c">
              {times.map((t) => (
                <div className="linha" key={t.id}><div className="t"><b>{t.nome}</b><span>{t.cicloInicio ? `Desde ${t.cicloInicio.split("-").reverse().join("/")}` : ""}</span></div>{t.ativo ? <span className="chip ok">ativo</span> : <span className="chip">guardado</span>}</div>
              ))}
              {novoTime ? (
                <form style={{ display: "grid", gap: 10, marginTop: 12 }} onSubmit={trocarDeTime}>
                  <label className="lb">Nome do time novo<input className="in" name="nome" required autoFocus /></label>
                  <p className="nota" style={{ marginTop: 0 }}>O time atual fica guardado, e os links das pessoas dele param de funcionar.</p>
                  <div style={{ display: "flex", gap: 8 }}><button className="bt pq" type="submit">Começar o time novo</button><button className="bt fan pq" type="button" onClick={() => setNovoTime(false)}>Cancelar</button></div>
                </form>
              ) : (
                <button className="bt sec pq" style={{ marginTop: 12 }} onClick={() => setNovoTime(true)}>Começar com outro time</button>
              )}
            </div>
          </section>
        </div>
      </div>
      {aviso && <div className="toast" role="status">{aviso}</div>}
    </>
  );
}
