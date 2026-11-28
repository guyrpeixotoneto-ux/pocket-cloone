// Confere que migrations/ está em dia com shared/schema.ts: roda o gerador do
// drizzle-kit numa CÓPIA da pasta e falha se ele quiser criar uma migration nova.
// Esqueceu de rodar `npm run db:generate`? É aqui que aparece.
//
// Cuidado com o drizzle-kit: ele não aceita caminho absoluto em --out e termina
// com código 0 mesmo quando dá erro. Por isso a cópia fica dentro do projeto e o
// resultado é lido na saída: só passa com "No schema changes".
import { cpSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";

const COPIA = ".conferencia-migrations";
if (existsSync(COPIA)) rmSync(COPIA, { recursive: true, force: true });
try {
  cpSync("migrations", COPIA, { recursive: true });
  const r = spawnSync("npx", ["drizzle-kit", "generate", "--dialect", "postgresql", "--schema", "./shared/schema.ts", "--out", COPIA, "--name", "conferencia"], { encoding: "utf8", input: "" });
  const saida = `${r.stdout}\n${r.stderr}`;
  if (/No schema changes/i.test(saida)) {
    console.log("✓ migrations em dia com o schema");
  } else if (/Your SQL migration file/i.test(saida)) {
    console.error("✗ shared/schema.ts mudou e falta migration. Rode `npm run db:generate` e confira o .sql gerado.");
    process.exitCode = 1;
  } else {
    console.error("✗ Não deu para conferir as migrations. Saída do drizzle-kit:\n" + saida.slice(-2000));
    process.exitCode = 1;
  }
} finally {
  rmSync(COPIA, { recursive: true, force: true });
}
