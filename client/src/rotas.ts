// As telas do app, na ordem do menu. A chave é o #hash da tela.
export type Rota = { chave: string; nome: string; grupo: "gestao" | "engrenagens" | "metodo" | "voce"; engrenagem?: string; pronta: boolean };

export const ROTAS: Rota[] = [
  { chave: "painel", nome: "Painel", grupo: "gestao", pronta: true },
  { chave: "reuniao", nome: "Reunião", grupo: "gestao", pronta: false },
  { chave: "evolucao", nome: "Evolução", grupo: "gestao", pronta: false },
  { chave: "rotina", nome: "Rotina", grupo: "engrenagens", engrenagem: "rotina", pronta: false },
  { chave: "equipe", nome: "Equipe", grupo: "engrenagens", engrenagem: "equipe", pronta: false },
  { chave: "cliente", nome: "Cliente", grupo: "engrenagens", engrenagem: "cliente", pronta: false },
  { chave: "acoes", nome: "Ações", grupo: "engrenagens", engrenagem: "acoes", pronta: false },
  { chave: "padrao", nome: "Padrão", grupo: "engrenagens", engrenagem: "padrao", pronta: false },
  { chave: "auditoria", nome: "Auditoria", grupo: "engrenagens", engrenagem: "auditoria", pronta: false },
  { chave: "metas", nome: "Meta", grupo: "engrenagens", engrenagem: "meta", pronta: false },
  { chave: "diagnostico", nome: "Diagnóstico", grupo: "metodo", pronta: true },
  { chave: "cartas", nome: "Cartas e missões", grupo: "metodo", pronta: true },
  { chave: "time", nome: "Time", grupo: "voce", pronta: false },
  { chave: "avisos", nome: "Avisos", grupo: "voce", pronta: false },
  { chave: "conta", nome: "Conta", grupo: "voce", pronta: false },
];

export const GRUPOS: Record<Rota["grupo"], string> = {
  gestao: "Minha gestão",
  engrenagens: "As 7 engrenagens",
  metodo: "Método",
  voce: "Você",
};
