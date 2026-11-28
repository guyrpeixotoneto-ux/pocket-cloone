// O conteúdo do método é público e igual para todas as contas: afirmações,
// faixas, engrenagens, cartas (edição 2) e missões.
import type { Express } from "express";
import afirmacoes from "../../shared/conteudo/afirmacoes.json" with { type: "json" };
import cartas from "../../shared/conteudo/cartas.json" with { type: "json" };
import engrenagens from "../../shared/conteudo/engrenagens.json" with { type: "json" };
import faixas from "../../shared/conteudo/faixas.json" with { type: "json" };
import missoes from "../../shared/conteudo/missoes.json" with { type: "json" };

const CONTEUDO = { afirmacoes, cartas, engrenagens, faixas, missoes } as const;
type Tipo = keyof typeof CONTEUDO;

export function registrarRotasDeConteudo(app: Express) {
  app.get("/api/conteudo/:tipo", (req, res) => {
    const tipo = req.params.tipo as Tipo;
    if (!(tipo in CONTEUDO)) {
      res.status(404).json({ message: "Conteúdo não encontrado" });
      return;
    }
    res.set("Cache-Control", "public, max-age=3600").json(CONTEUDO[tipo]);
  });
}
