import { useEffect, useRef, useState } from "react";
import { api, ErroDaApi, type Hoje, type ItemDeHoje } from "../api";
import { enviarFoto } from "../foto";

/** A rotina de hoje no celular de quem é do time: marcar com um toque ou com foto. */
export function RotinaDeHoje({ aoCarregar }: { aoCarregar?: (n: number) => void }) {
  const [h, setH] = useState<Hoje | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  async function carregar() {
    try {
      const r = await api<Hoje>("/api/rotina/hoje");
      setH(r);
      aoCarregar?.(r.itens.length);
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão.");
    }
  }
  useEffect(() => { void carregar(); }, []);

  async function marcar(item: ItemDeHoje, arquivoId?: number) {
    setOcupado(item.id);
    setErro("");
    try {
      if (item.estado === "feito") await api(`/api/execucoes?combinadoId=${item.id}&dia=${h!.hoje}`, { method: "DELETE" });
      else await api("/api/execucoes", { method: "PUT", json: { combinadoId: item.id, dia: h!.hoje, feito: true, arquivoId } });
      if (item.estado !== "feito") { setAviso("Feito. Já aparece para quem lidera o time."); window.setTimeout(() => setAviso(""), 2500); }
      await carregar();
    } catch (e) {
      setErro(e instanceof ErroDaApi || e instanceof Error ? e.message : "Sem conexão.");
    } finally {
      setOcupado(null);
    }
  }

  async function comFoto(item: ItemDeHoje, arquivo: File | undefined) {
    if (!arquivo) return;
    setOcupado(item.id);
    try {
      const f = await enviarFoto(arquivo);
      await marcar(item, f.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para enviar a foto.");
      setOcupado(null);
    }
  }

  if (!h) return erro ? <div className="aviso al">{erro}</div> : null;
  if (h.itens.length === 0) return null;
  const feitos = h.itens.filter((i) => i.estado === "feito").length;

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <b style={{ fontSize: 13, color: "var(--titulo)" }}>Sua rotina de hoje</b>
        <span style={{ fontSize: 12.5, color: "var(--mudo)" }}>{feitos} de {h.itens.length}</span>
      </div>
      {h.itens.map((item) => <Tarefa key={item.id} item={item} ocupado={ocupado === item.id} aoMarcar={() => marcar(item)} aoFoto={(f) => comFoto(item, f)} />)}
      {erro && <div className="aviso al" role="alert">{erro}</div>}
      {aviso && <div className="toast" role="status">{aviso}</div>}
    </div>
  );
}

function Tarefa({ item, ocupado, aoMarcar, aoFoto }: { item: ItemDeHoje; ocupado: boolean; aoMarcar: () => void; aoFoto: (f: File | undefined) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const feito = item.estado === "feito";
  const atrasado = item.estado === "falta";
  const tocar = () => (item.prova === "foto" && !feito ? entrada.current?.click() : aoMarcar());
  return (
    <div className="tarefa" style={atrasado ? { borderColor: "var(--mal)" } : undefined}>
      <button className={"ck" + (feito ? " ok" : "")} onClick={tocar} disabled={ocupado} aria-pressed={feito}
        aria-label={feito ? `Desfazer: ${item.nome}` : item.prova === "foto" ? `Tirar foto: ${item.nome}` : `Marcar feito: ${item.nome}`}>
        <svg className="i s" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
      </button>
      <div className="t">
        <b>{item.nome}</b>
        <span>até {item.horario} · {item.prova === "foto" ? (feito ? "foto enviada" : "toque para tirar a foto") : "um toque"}{atrasado ? " · passou do horário" : ""}</span>
      </div>
      {item.fotoUrl && <a href={item.fotoUrl} target="_blank" rel="noreferrer" className="lnk">ver foto</a>}
      <input ref={entrada} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { aoFoto(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
