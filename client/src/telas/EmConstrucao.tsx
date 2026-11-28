import { Cabeca } from "../componentes/Moldura";

export function EmConstrucao({ nome }: { nome: string }) {
  return (
    <>
      <Cabeca ey="A construir" t1={`${nome}.`} t2="Ainda não está no app." sub="O desenho aprovado desta tela está no protótipo (docs/prototipo/pocket-cloone-prototipo.html). A ordem de construção está em docs/PLANO.md." />
    </>
  );
}
