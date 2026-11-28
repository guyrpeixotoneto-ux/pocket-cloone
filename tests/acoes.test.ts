import { describe, expect, it } from "vitest";
import { situacaoDoPrazo, pedeAtencao, provaValida, ordenarAcoes } from "../shared/acoes";

describe("prazo da ação", () => {
  const hoje = "2026-11-26";
  it("classifica pelo dia em relação a hoje", () => {
    expect(situacaoDoPrazo("2026-11-25", "fazendo", hoje)).toBe("vencida");
    expect(situacaoDoPrazo("2026-11-26", "a_fazer", hoje)).toBe("vence_hoje");
    expect(situacaoDoPrazo("2026-11-27", "a_fazer", hoje)).toBe("vence_amanha");
    expect(situacaoDoPrazo("2026-12-10", "a_fazer", hoje)).toBe("no_prazo");
  });
  it("feita não vence", () => {
    expect(situacaoDoPrazo("2026-11-01", "feita", hoje)).toBe("feita");
    expect(pedeAtencao("feita")).toBe(false);
    expect(pedeAtencao("vence_amanha")).toBe(true);
  });
});

describe("prova", () => {
  it("vale com texto de verdade ou com foto", () => {
    expect(provaValida({ texto: "  ok " })).toBe(false);
    expect(provaValida({ texto: "Contrato assinado em 25/11" })).toBe(true);
    expect(provaValida({ arquivoId: 7 })).toBe(true);
    expect(provaValida({})).toBe(false);
  });
});

describe("ordem da lista", () => {
  it("vencidas e prazos próximos primeiro; feitas no fim", () => {
    const lista = [
      { id: 1, prazo: "2026-12-10", status: "a_fazer" as const },
      { id: 2, prazo: "2026-11-01", status: "feita" as const, concluidaEm: "2026-11-20" },
      { id: 3, prazo: "2026-11-20", status: "fazendo" as const },
      { id: 4, prazo: "2026-11-02", status: "feita" as const, concluidaEm: "2026-11-25" },
    ];
    expect(ordenarAcoes(lista).map((a) => a.id)).toEqual([3, 1, 4, 2]);
  });
});
