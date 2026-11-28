// Datas no fuso do produto. "Hoje" é o dia em Brasília, não o do servidor.
// Datas trafegam como "AAAA-MM-DD"; horas como "HH:MM".
export const FUSO = "America/Sao_Paulo";

export function agoraNoFuso(d: Date = new Date(), fuso = FUSO): { data: string; hora: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

const utc = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};

/** 1 = segunda … 7 = domingo. */
export function diaDaSemana(iso: string): number {
  const d = utc(iso).getUTCDay();
  return d === 0 ? 7 : d;
}

export function somarDias(iso: string, n: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A segunda-feira da semana de uma data. */
export function segundaDe(iso: string): string {
  return somarDias(iso, 1 - diaDaSemana(iso));
}

export const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime()) && utc(s).toISOString().slice(0, 10) === s;
export const ehHora = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const NOMES_DOS_DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
