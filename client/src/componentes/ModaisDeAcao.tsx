import { useEffect, useRef, useState, type FormEvent } from "react";
import { somarDias, agoraNoFuso } from "@shared/datas";
import { ORIGENS, NOME_DA_ORIGEM, type Origem } from "@shared/acoes";
import { api, ErroDaApi, type Acao, type PessoaDoTime } from "../api";
import { enviarFoto } from "../foto";
import { Icone } from "./Icone";

export type RascunhoDeAcao = { titulo?: string; donoId?: number; origem?: Origem; origemRef?: string; provaCombinada?: string };

function Modal({ titulo, sub, aoFechar, children }: { titulo: string; sub?: string; aoFechar: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aoFechar]);
  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="dlg" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="dlg-h"><div><h2>{titulo}</h2>{sub && <p>{sub}</p>}</div><button className="ib" onClick={aoFechar} aria-label="Fechar"><Icone nome="x" pequeno /></button></div>
        {children}
      </div>
    </div>
  );
}

/** Abrir uma ação, de qualquer lugar: tela Ações, rotina que falhou, carta, diagnóstico. */
export function NovaAcao({ rascunho = {}, aoFechar, aoCriar }: { rascunho?: RascunhoDeAcao; aoFechar: () => void; aoCriar: (a: Acao) => void }) {
  const [pessoas, setPessoas] = useState<PessoaDoTime[] | null>(null);
  // Controlado: a lista do time chega depois, e o dono sugerido precisa valer quando ela chegar.
  const [donoId, setDonoId] = useState<number | undefined>(rascunho.donoId);
  const [erro, setErro] = useState("");
  useEffect(() => {
    api<PessoaDoTime[]>("/api/time/pessoas").then((l) => {
      const ativas = l.filter((p) => p.ativa);
      setPessoas(ativas);
      setDonoId((atual) => (atual && ativas.some((p) => p.id === atual) ? atual : ativas[0]?.id));
    }).catch(() => setPessoas([]));
  }, []);

  async function salvar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    try {
      const a = await api<Acao>("/api/acoes", { method: "POST", json: {
        titulo: f.get("titulo"), donoId, prazo: f.get("prazo"), provaCombinada: f.get("provaCombinada"),
        origem: f.get("origem"), origemRef: rascunho.origemRef,
      } });
      aoCriar(a);
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }

  return (
    <Modal titulo="Nova ação" sub="Dono, prazo e prova. Só conta como feita com a prova." aoFechar={aoFechar}>
      <form className="dlg-c" onSubmit={salvar}>
        <label className="lb">O que vai ser feito<input className="in" name="titulo" required minLength={5} defaultValue={rascunho.titulo} autoFocus placeholder="Ex.: Trocar o fornecedor de embalagem que atrasa" /></label>
        <div className="g g-2" style={{ gap: 12 }}>
          <label className="lb">Dono
            <select className="in" name="donoId" required value={donoId ?? ""} onChange={(e) => setDonoId(Number(e.target.value))} disabled={!pessoas}>
              {!pessoas && <option value="">Carregando…</option>}
              {pessoas?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <label className="lb">Prazo<input className="in" name="prazo" type="date" required defaultValue={somarDias(agoraNoFuso().data, 7)} min={agoraNoFuso().data} /></label>
        </div>
        <label className="lb">Como vamos saber que foi feito <small>a prova</small>
          <input className="in" name="provaCombinada" required minLength={3} defaultValue={rascunho.provaCombinada} placeholder="Ex.: foto do quadro, contrato assinado" />
        </label>
        <label className="lb">De onde veio
          <select className="in" name="origem" defaultValue={rascunho.origem ?? "reuniao"}>{ORIGENS.map((o) => <option key={o} value={o}>{NOME_DA_ORIGEM[o]}</option>)}</select>
        </label>
        {erro && <div className="aviso al" role="alert">{erro}</div>}
        <div className="dlg-p" style={{ padding: 0 }}><button type="button" className="bt sec" onClick={aoFechar}>Cancelar</button><button className="bt" type="submit" disabled={!donoId}>Criar ação</button></div>
      </form>
    </Modal>
  );
}

/** Concluir com prova: texto ou foto. Sem prova, a ação continua aberta. */
export function ConcluirAcao({ acao, aoFechar, aoConcluir }: { acao: Acao; aoFechar: () => void; aoConcluir: (a: Acao) => void }) {
  const [texto, setTexto] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  async function concluir(ev: FormEvent) {
    ev.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const arquivoId = foto ? (await enviarFoto(foto)).id : undefined;
      aoConcluir(await api<Acao>(`/api/acoes/${acao.id}/concluir`, { method: "POST", json: { provaRegistrada: texto || undefined, arquivoId } }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Sem conexão.");
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Concluir com prova" sub={acao.titulo} aoFechar={aoFechar}>
      <form className="dlg-c" onSubmit={concluir}>
        <div className="bloco"><h4>Prova combinada</h4><p>{acao.provaCombinada}</p></div>
        <button type="button" className="op" style={{ justifyContent: "center", padding: 18, borderStyle: "dashed", borderRadius: 14 }} onClick={() => entrada.current?.click()}>
          {foto ? `Foto: ${foto.name}` : "Tirar ou anexar uma foto"}
        </button>
        <input ref={entrada} type="file" accept="image/*" capture="environment" hidden onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
        <label className="lb">Ou descreva a prova<textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: contrato assinado em 25/11, o fornecedor novo entrega às terças" /></label>
        {erro && <div className="aviso al" role="alert">{erro}</div>}
        <div className="dlg-p" style={{ padding: 0 }}>
          <button type="button" className="bt sec" onClick={aoFechar}>Cancelar</button>
          <button className="bt" type="submit" disabled={enviando || (!foto && texto.trim().length < 3)}>{enviando ? "Enviando…" : "Concluir com prova"}</button>
        </div>
      </form>
    </Modal>
  );
}

/** A prova não confere: a gestora reabre e diz por quê. */
export function ReabrirAcao({ acao, aoFechar, aoReabrir }: { acao: Acao; aoFechar: () => void; aoReabrir: (a: Acao) => void }) {
  const [erro, setErro] = useState("");
  async function reabrir(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    try {
      aoReabrir(await api<Acao>(`/api/acoes/${acao.id}/reabrir`, { method: "POST", json: { motivo: new FormData(ev.currentTarget).get("motivo") } }));
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }
  return (
    <Modal titulo="A prova não confere" sub={acao.titulo} aoFechar={aoFechar}>
      <form className="dlg-c" onSubmit={reabrir}>
        <div className="bloco"><h4>Prova registrada</h4><p>{acao.provaRegistrada ?? "Foto"}{acao.fotoUrl && <> · <a className="lnk" href={acao.fotoUrl} target="_blank" rel="noreferrer">ver foto</a></>}</p></div>
        <label className="lb">O que falta<textarea name="motivo" required minLength={3} placeholder="Ex.: falar com o fornecedor não é assinar o contrato" /></label>
        {erro && <div className="aviso al" role="alert">{erro}</div>}
        <div className="dlg-p" style={{ padding: 0 }}><button type="button" className="bt sec" onClick={aoFechar}>Cancelar</button><button className="bt" type="submit">Reabrir a ação</button></div>
      </form>
    </Modal>
  );
}
