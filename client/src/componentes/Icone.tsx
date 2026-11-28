// Ícones no traço do lucide, desenhados à mão para não carregar a biblioteca.
const P: Record<string, string> = {
  painel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  reuniao: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  evolucao: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  rotina: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  equipe: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  cliente: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  acoes: '<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>',
  padrao: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  auditoria: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  meta: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  diagnostico: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  cartas: '<rect x="2" y="6" width="14" height="16" rx="2"/><path d="M6 2h12a2 2 0 0 1 2 2v14"/>',
  time: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  avisos: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  conta: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  volta: '<path d="m15 18-6-6 6-6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};
export function Icone({ nome, pequeno }: { nome: string; pequeno?: boolean }) {
  return <svg className={"i" + (pequeno ? " s" : "")} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[nome] ?? "" }} />;
}

/** O símbolo da marca Cloone (client/src/components/ClooneMark.tsx no Cloone). */
export function MarcaCloone() {
  const segs = [
    "M432.67 358.00 A204 204 0 0 1 341.75 441.10 L305.60 363.07 A118 118 0 0 0 358.19 315.00 Z",
    "M311.74 452.24 A204 204 0 0 1 188.62 448.55 L217.03 367.38 A118 118 0 0 0 288.24 369.51 Z",
    "M159.33 435.64 A204 204 0 0 1 73.55 347.25 L150.46 308.78 A118 118 0 0 0 200.08 359.91 Z",
    "M61.52 317.59 A204 204 0 0 1 61.52 194.41 L143.51 220.38 A118 118 0 0 0 143.51 291.62 Z",
    "M73.55 164.75 A204 204 0 0 1 159.33 76.36 L200.08 152.09 A118 118 0 0 0 150.46 203.22 Z",
    "M188.62 63.45 A204 204 0 0 1 311.74 59.76 L288.24 142.49 A118 118 0 0 0 217.03 144.62 Z",
    "M341.75 70.90 A204 204 0 0 1 432.67 154.00 L358.19 197.00 A118 118 0 0 0 305.60 148.93 Z",
  ];
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true">
      {segs.map((d) => <path key={d} d={d} fill="currentColor" stroke="currentColor" strokeWidth={14} strokeLinejoin="round" />)}
      <circle cx={338} cy={256} r={30} fill="currentColor" />
    </svg>
  );
}
