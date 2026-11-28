// Entradas da API, validadas igual no app e no servidor.
import { z } from "zod";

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
