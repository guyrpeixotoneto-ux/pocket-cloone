import { useCallback, useEffect, useState } from "react";
import { ROTAS } from "./rotas";
import { api, type Eu } from "./api";
import { Moldura } from "./componentes/Moldura";
import { Painel } from "./telas/Painel";
import { Diagnostico } from "./telas/Diagnostico";
import { Cartas } from "./telas/Cartas";
import { Time } from "./telas/Time";
import { Rotina } from "./telas/Rotina";
import { Acoes } from "./telas/Acoes";
import { Entrar } from "./telas/Entrar";
import { Hoje } from "./telas/Hoje";
import { EmConstrucao } from "./telas/EmConstrucao";

function rotaAtual() {
  const h = location.hash.replace("#", "");
  return ROTAS.some((r) => r.chave === h) ? h : "painel";
}

export function App() {
  const [eu, setEu] = useState<Eu | null | "carregando">("carregando");
  const [rota, setRota] = useState(rotaAtual);
  const linkInvalido = location.hash === "#link-invalido";

  // Sem sessão (401) ou sem conexão: mostra a tela de entrar.
  const carregarEu = useCallback(async () => {
    setEu(await api<Eu>("/api/eu").catch(() => null));
  }, []);

  useEffect(() => { void carregarEu(); }, [carregarEu]);
  useEffect(() => {
    const ao = () => { setRota(rotaAtual()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", ao);
    return () => window.removeEventListener("hashchange", ao);
  }, []);

  async function sair() {
    await api("/api/sair", { method: "POST" }).catch(() => undefined);
    setEu(null);
  }

  if (eu === "carregando") return <div className="vazio" style={{ padding: 60 }}>Carregando…</div>;
  if (eu === null) return <Entrar aoEntrar={setEu} linkInvalido={linkInvalido} />;
  if (eu.tipo === "pessoa") return <Hoje eu={eu} aoSair={sair} />;

  const tela =
    rota === "painel" ? <Painel nome={eu.conta.nome} />
    : rota === "diagnostico" ? <Diagnostico />
    : rota === "cartas" ? <Cartas />
    : rota === "rotina" ? <Rotina />
    : rota === "acoes" ? <Acoes />
    : rota === "time" ? <Time eu={eu} aoTrocarDeTime={carregarEu} />
    : <EmConstrucao nome={ROTAS.find((r) => r.chave === rota)!.nome} />;
  return <Moldura atual={rota} nome={eu.conta.nome} aoSair={sair}>{tela}</Moldura>;
}
