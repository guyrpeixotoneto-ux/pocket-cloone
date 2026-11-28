import { useEffect, useState } from "react";
import { ROTAS } from "./rotas";
import { Moldura } from "./componentes/Moldura";
import { Painel } from "./telas/Painel";
import { Diagnostico } from "./telas/Diagnostico";
import { Cartas } from "./telas/Cartas";
import { EmConstrucao } from "./telas/EmConstrucao";

function rotaAtual() {
  const h = location.hash.replace("#", "");
  return ROTAS.some((r) => r.chave === h) ? h : "painel";
}

export function App() {
  const [rota, setRota] = useState(rotaAtual);
  useEffect(() => {
    const ao = () => { setRota(rotaAtual()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", ao);
    return () => window.removeEventListener("hashchange", ao);
  }, []);
  const tela = rota === "painel" ? <Painel /> : rota === "diagnostico" ? <Diagnostico /> : rota === "cartas" ? <Cartas />
    : <EmConstrucao nome={ROTAS.find((r) => r.chave === rota)!.nome} />;
  return <Moldura atual={rota}>{tela}</Moldura>;
}
