import { describe, expect, it } from "vitest";
import { agoraNoFuso, diaDaSemana, segundaDe, somarDias, ehData, ehHora } from "../shared/datas";
import { estadoDoDia, gradeDaSemana, aderenciaDe, podeRegistrar } from "../shared/rotina";

describe("datas no fuso de Brasília", () => {
  it("usa o dia de Brasília, não o do servidor", () => {
    // 02h00 UTC de 27/11 ainda é 23h00 de 26/11 em Brasília.
    expect(agoraNoFuso(new Date("2026-11-27T02:00:00Z"))).toEqual({ data: "2026-11-26", hora: "23:00" });
  });
  it("conta a semana de segunda a domingo", () => {
    expect(diaDaSemana("2026-11-23")).toBe(1);
    expect(diaDaSemana("2026-11-29")).toBe(7);
    expect(segundaDe("2026-11-29")).toBe("2026-11-23");
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("valida data e hora", () => {
    expect(ehData("2026-02-30")).toBe(false);
    expect(ehData("2026-02-28")).toBe(true);
    expect(ehHora("24:00")).toBe(false);
    expect(ehHora("06:45")).toBe(true);
  });
});

describe("estado de cada dia", () => {
  const c = { id: 1, dias: [1, 2, 3, 4, 5], horario: "19:00", donoId: 9 };
  const agora = { data: "2026-11-26", hora: "10:00" }; // quinta, 10h
  it("hoje antes do horário é pendente; depois, sem registro, é falta", () => {
    expect(estadoDoDia(c, "2026-11-26", undefined, agora)).toBe("pendente");
    expect(estadoDoDia(c, "2026-11-26", undefined, { ...agora, hora: "19:01" })).toBe("falta");
  });
  it("passado sem registro é falta; futuro é futuro; fim de semana não se aplica", () => {
    expect(estadoDoDia(c, "2026-11-25", undefined, agora)).toBe("falta");
    expect(estadoDoDia(c, "2026-11-27", undefined, agora)).toBe("futuro");
    expect(estadoDoDia(c, "2026-11-28", undefined, agora)).toBe("nao_se_aplica");
  });
  it("antes de o combinado existir, nada é devido", () => {
    expect(estadoDoDia({ ...c, desde: "2026-11-26" }, "2026-11-25", undefined, agora)).toBe("nao_se_aplica");
    expect(podeRegistrar({ ...c, desde: "2026-11-26" }, "2026-11-25", "2026-11-26").ok).toBe(false);
  });
  it("o registro manda: feito é feito, não feito é falta", () => {
    expect(estadoDoDia(c, "2026-11-24", { combinadoId: 1, dia: "2026-11-24", feito: true }, agora)).toBe("feito");
    expect(estadoDoDia(c, "2026-11-26", { combinadoId: 1, dia: "2026-11-26", feito: false }, agora)).toBe("falta");
  });
});

describe("aderência da semana", () => {
  it("conta só o que era devido", () => {
    expect(aderenciaDe(["feito", "falta", "pendente", "futuro", "nao_se_aplica"])).toBe(50);
    expect(aderenciaDe(["pendente", "futuro"])).toBeNull();
  });
  it("monta a grade da semana com aderência por combinado e geral", () => {
    const combinados = [{ id: 1, dias: [1, 2, 3, 4, 5], horario: "07:00", donoId: 1 }, { id: 2, dias: [1, 3], horario: "14:00", donoId: 2 }];
    const execucoes = [
      { combinadoId: 1, dia: "2026-11-23", feito: true }, { combinadoId: 1, dia: "2026-11-24", feito: true },
      { combinadoId: 1, dia: "2026-11-25", feito: true }, { combinadoId: 2, dia: "2026-11-23", feito: true },
    ];
    const g = gradeDaSemana(combinados, execucoes, "2026-11-23", { data: "2026-11-26", hora: "10:00" });
    expect(g.dias[0]).toBe("2026-11-23");
    expect(g.linhas[0].estados.slice(0, 5)).toEqual(["feito", "feito", "feito", "falta", "futuro"]);
    expect(g.linhas[1]).toMatchObject({ aderencia: 50, faltas: 1 });
    expect(g.aderencia).toBe(67); // 4 feitos de 6 devidos
  });
});

describe("quando dá para registrar", () => {
  const c = { id: 1, dias: [1, 3], horario: "07:00", donoId: 1 };
  it("não deixa registrar o futuro nem dia fora do combinado", () => {
    expect(podeRegistrar(c, "2026-11-27", "2026-11-26").ok).toBe(false);
    expect(podeRegistrar(c, "2026-11-24", "2026-11-26").ok).toBe(false);
    expect(podeRegistrar(c, "2026-11-25", "2026-11-26").ok).toBe(true);
  });
});
