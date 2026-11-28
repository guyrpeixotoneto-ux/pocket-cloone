import { describe, expect, it } from "vitest";
import { notaDaVerificacao, aderencia, testeDaOrdem, armadilhaDoHeroi, nps } from "../shared/regras";

describe("régua 0-1-3", () => {
  it("o 'mais ou menos' pontua quase como falha", () => {
    expect(notaDaVerificacao([1, 1, 1])).toBe(33);
    expect(notaDaVerificacao([3, 3, 3, 0])).toBe(75);
    expect(notaDaVerificacao([])).toBeNull();
  });
  it("recusa nota que não está na régua", () => {
    expect(() => notaDaVerificacao([2 as never])).toThrow();
  });
});

describe("aderência", () => {
  it("não conta o combinado de hoje que ainda está no prazo", () => {
    expect(aderencia([{ devido: true, feito: true }, { devido: true, feito: false }, { devido: true, feito: false, aindaNoPrazo: true }])).toBe(50);
  });
});

describe("Teste da Ordem", () => {
  it("trava na primeira engrenagem de baixo que falhou", () => {
    expect(testeDaOrdem({ combinadosComDonoEHorario: 6, aderencia: 84, ultimaVerificacao: 71 })).toEqual({ podeCobrar: false, travouEm: "auditoria_confirma" });
    expect(testeDaOrdem({ combinadosComDonoEHorario: 0, aderencia: 99, ultimaVerificacao: 99 }).travouEm).toBe("rotina_existe");
    expect(testeDaOrdem({ combinadosComDonoEHorario: 3, aderencia: 90, ultimaVerificacao: 85 }).podeCobrar).toBe(true);
  });
});

describe("equipe e cliente", () => {
  it("aponta a tarefa que só uma pessoa faz sozinha", () => {
    expect(armadilhaDoHeroi({ pedro: 2, ana: 1 })).toEqual({ risco: true, unicoDono: "pedro" });
    expect(armadilhaDoHeroi({ pedro: 2, ana: 2 }).risco).toBe(false);
  });
  it("calcula NPS e eNPS", () => {
    expect(nps([9, 10, 8, 7, 9, 6])).toBe(33);
    expect(nps([])).toBeNull();
  });
});
