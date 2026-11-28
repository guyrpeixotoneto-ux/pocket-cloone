// Sobe o servidor A PARTIR DO BUILD (dist/), como em produção, e confere que ele
// responde. Pega o que os testes não pegam: import que o Vite aceita e o Node recusa,
// arquivo que não foi para o dist, caminho do app errado.
import { spawn } from "node:child_process";

const porta = 5300 + Math.floor(Math.random() * 500);
const env = { ...process.env, PORT: String(porta), NODE_ENV: "production" };
delete env.DATABASE_URL; // sobe sem banco: as rotas de banco respondem 503, mas todo módulo é carregado
const srv = spawn("node", ["dist/server/server/index.js"], { env, stdio: ["ignore", "pipe", "pipe"] });
let saida = "";
srv.stdout.on("data", (d) => (saida += d));
srv.stderr.on("data", (d) => (saida += d));

const falhar = (msg) => {
  console.error("✗ " + msg + "\n" + saida);
  srv.kill();
  process.exit(1);
};

const inicio = Date.now();
while (!saida.includes("Pocket Cloone na porta")) {
  if (srv.exitCode !== null) falhar("O servidor não subiu.");
  if (Date.now() - inicio > 10_000) falhar("O servidor não subiu em 10 segundos.");
  await new Promise((r) => setTimeout(r, 100));
}

const base = `http://127.0.0.1:${porta}`;
const checar = async (caminho, esperado) => {
  const r = await fetch(base + caminho);
  const texto = await r.text();
  if (r.status !== esperado.status || (esperado.contem && !texto.includes(esperado.contem))) falhar(`${caminho}: ${r.status} ${texto.slice(0, 120)}`);
  console.log(`✓ ${caminho} → ${r.status}`);
};
await checar("/api/saude", { status: 200, contem: '"ok":true' });
await checar("/api/conteudo/cartas", { status: 200, contem: '"edicao":2' });
await checar("/api/eu", { status: 503 });
await checar("/", { status: 200, contem: '<div id="raiz">' });
await checar("/cartas/rotina-01.webp", { status: 200 });
srv.kill();
console.log("Smoke ok.");
