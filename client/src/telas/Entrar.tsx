import { useState, type FormEvent } from "react";
import { api, ErroDaApi, type Eu } from "../api";
import { MarcaCloone } from "../componentes/Icone";

/** Entrar e criar conta, na moldura do primeiro acesso do protótipo. */
export function Entrar({ aoEntrar, linkInvalido }: { aoEntrar: (eu: Eu) => void; linkInvalido?: boolean }) {
  const [modo, setModo] = useState<"entrar" | "criar">("criar");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>;
    setErro("");
    setEnviando(true);
    try {
      const eu = await api<Eu>(modo === "criar" ? "/api/conta" : "/api/entrar", { method: "POST", json: d });
      history.replaceState(null, "", "#painel");
      aoEntrar(eu);
    } catch (e) {
      setErro(e instanceof ErroDaApi ? e.message : "Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="ob">
      <div className="ob-top"><span className="topo-m"><MarcaCloone /><b>Cloone</b><small>Pocket</small></span></div>
      <div className="ob-c">
        {linkInvalido && <div className="aviso al"><b>Este link não vale mais.</b> Peça um novo link para quem lidera o seu time.</div>}
        {modo === "criar" ? (
          <>
            <h1>Você lidera um time. <span>Vamos girar o motor dele.</span></h1>
            <p className="ob-s">A conta é sua, no seu nome. Quem você lidera entra de graça, pelo link, sem senha.</p>
          </>
        ) : (
          <h1>Que bom te ver. <span>Entre na sua conta.</span></h1>
        )}
        <form className="ob-f" onSubmit={enviar} key={modo}>
          {modo === "criar" && <label className="lb">Seu nome<input className="in" name="nome" required autoComplete="name" /></label>}
          <label className="lb">E-mail<input className="in" name="email" type="email" required autoComplete="email" /></label>
          <label className="lb">Senha {modo === "criar" && <small>pelo menos 8 caracteres</small>}
            <input className="in" name="senha" type="password" required minLength={modo === "criar" ? 8 : 1} autoComplete={modo === "criar" ? "new-password" : "current-password"} />
          </label>
          {modo === "criar" && (
            <>
              <label className="lb">Como se chama o time que você lidera?<input className="in" name="nomeDoTime" required placeholder="Ex.: Loja Centro" /></label>
              <div className="g g-2" style={{ gap: 12 }}>
                <label className="lb">Seu cargo <small>opcional</small><input className="in" name="cargo" placeholder="Ex.: Gerente" /></label>
                <label className="lb">WhatsApp <small>opcional</small><input className="in" name="whatsapp" inputMode="tel" /></label>
              </div>
            </>
          )}
          {erro && <p className="aviso al" role="alert">{erro}</p>}
          <button className="bt" type="submit" disabled={enviando}>{enviando ? "Um instante…" : modo === "criar" ? "Criar minha conta" : "Entrar"}</button>
          <button className="bt fan" type="button" onClick={() => { setModo(modo === "criar" ? "entrar" : "criar"); setErro(""); }}>
            {modo === "criar" ? "Já tenho conta" : "Criar uma conta"}
          </button>
        </form>
      </div>
    </div>
  );
}
