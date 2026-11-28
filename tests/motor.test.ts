import { describe, expect, it } from "vitest";
import { percentualDaMedia, faixaDe, resultadoDoDiagnostico, maisFraca, maiorDistancia, geral, type Resultado } from "../shared/motor";
import afirmacoes from "../shared/conteudo/afirmacoes.json";
import cartas from "../shared/conteudo/cartas.json";
import missoes from "../shared/conteudo/missoes.json";

const base: Resultado = { rotina: 52, equipe: 58, cliente: 47, acoes: 31, padrao: 39, auditoria: 42, meta: 55 };

describe("conteúdo do método", () => {
  it("tem 63 afirmações, 9 por engrenagem", () => {
    expect(afirmacoes.afirmacoes).toHaveLength(63);
    const por: Record<string, number> = {};
    for (const a of afirmacoes.afirmacoes) por[a.engrenagem] = (por[a.engrenagem] ?? 0) + 1;
    expect(Object.values(por)).toEqual([9, 9, 9, 9, 9, 9, 9]);
  });
  it("usa a edição 2 do baralho: 56 cartas, 8 por engrenagem, e 7 missões", () => {
    expect(cartas.edicao).toBe(2);
    expect(cartas.cartas).toHaveLength(56);
    expect(missoes.missoes.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("diagnóstico", () => {
  it("converte a média: 1 = 0%, 3 = 50%, 5 = 100%", () => {
    expect(percentualDaMedia(1)).toBe(0);
    expect(percentualDaMedia(3)).toBe(50);
    expect(percentualDaMedia(5)).toBe(100);
    expect(percentualDaMedia(9)).toBe(100);
  });
  it("encaixa nas seis faixas, sem buraco entre elas", () => {
    expect(faixaDe(54).nome).toBe("Fundação");
    expect(faixaDe(55).nome).toBe("Sincronização");
    expect(faixaDe(84.6).nome).toBe("Excelência");
    expect(faixaDe(100).nome).toBe("Referência");
  });
  it("ignora nota fora de 1 a 5", () => {
    expect(resultadoDoDiagnostico([{ engrenagem: "rotina", nota: 5 }, { engrenagem: "rotina", nota: 7 }])).toEqual({ rotina: 100 });
  });
  it("acha o foco e a maior distância", () => {
    expect(maisFraca(base)).toBe("acoes");
    expect(geral(base)).toBe(46);
    const time: Resultado = { ...base, rotina: 44, cliente: 52 };
    expect(maiorDistancia(base, time)).toEqual({ engrenagem: "rotina", diferenca: 8 });
  });
});

describe("visão do time", async () => {
  const { mediaDoTime, completo } = await import("../shared/motor");
  it("só mostra a média com 3 respostas ou mais", () => {
    expect(mediaDoTime([base, base])).toBeNull();
    const outro: Resultado = { ...base, rotina: 70 };
    expect(mediaDoTime([base, base, outro])?.rotina).toBe(58);
  });
  it("sabe quando o diagnóstico está completo", () => {
    expect(completo({ rotina: 10 })).toBe(false);
    expect(completo(base)).toBe(true);
  });
});
