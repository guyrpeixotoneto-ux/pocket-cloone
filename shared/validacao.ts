// Entradas da API, validadas igual no app e no servidor.
import { z } from "zod";
import { ehData, ehHora } from "./datas.js";

const nome = z.string().trim().min(2, "Escreva o nome com pelo menos 2 letras").max(80);
const email = z.string().trim().toLowerCase().email("E-mail inválido").max(160);
const senha = z.string().min(8, "A senha precisa de pelo menos 8 caracteres").max(200);
const opcional = () => z.string().trim().max(80).optional().transform((v) => (v ? v : undefined));

export const cadastroSchema = z.object({
  nome,
  email,
  senha,
  nomeDoTime: z.string().trim().min(2, "Dê um nome ao time").max(80),
  cargo: opcional(),
  whatsapp: opcional(),
});
export type Cadastro = z.input<typeof cadastroSchema>;

export const entrarSchema = z.object({ email, senha: z.string().min(1, "Digite a senha").max(200) });

export const pessoaSchema = z.object({ nome, funcao: opcional(), whatsapp: opcional() });
export const pessoaEdicaoSchema = z.object({ nome: nome.optional(), funcao: opcional(), whatsapp: opcional(), ativa: z.boolean().optional() });

export const novoTimeSchema = z.object({ nome: z.string().trim().min(2, "Dê um nome ao time").max(80) });

/** A primeira mensagem de erro, para responder { message }. */
export function primeiroErro(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Dados inválidos";
}

export const combinadoSchema = z.object({
  nome: z.string().trim().min(3, "Diga o que precisa acontecer").max(120),
  donoId: z.number().int().positive("Escolha quem é o dono"),
  horario: z.string().refine(ehHora, "Horário no formato 07:30"),
  dias: z.array(z.number().int().min(1).max(7)).min(1, "Escolha pelo menos um dia").max(7).transform((d) => [...new Set(d)].sort()),
  prova: z.enum(["toque", "foto"]),
});
export const combinadoEdicaoSchema = combinadoSchema.partial().extend({ ativo: z.boolean().optional() });

export const execucaoSchema = z.object({
  combinadoId: z.number().int().positive(),
  dia: z.string().refine(ehData, "Data inválida"),
  feito: z.boolean(),
  arquivoId: z.number().int().positive().optional(),
  observacao: z.string().trim().max(280).optional(),
});

export const acaoSchema = z.object({
  titulo: z.string().trim().min(5, "Diga o que vai ser feito").max(160),
  donoId: z.number().int().positive("Escolha quem é o dono"),
  prazo: z.string().refine(ehData, "Escolha o prazo"),
  provaCombinada: z.string().trim().min(3, "Diga como vamos saber que foi feito").max(160),
  origem: z.enum(["reuniao", "rotina", "diagnostico", "carta", "cliente", "auditoria", "um_a_um", "outro"]),
  origemRef: z.string().trim().max(60).optional(),
});
export const acaoEdicaoSchema = acaoSchema.partial().extend({ status: z.enum(["a_fazer", "fazendo"]).optional() });
export const concluirAcaoSchema = z.object({
  provaRegistrada: z.string().trim().max(400).optional(),
  arquivoId: z.number().int().positive().optional(),
});
export const reabrirAcaoSchema = z.object({ motivo: z.string().trim().min(3, "Diga por que a prova não confere").max(280) });
