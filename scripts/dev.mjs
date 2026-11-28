// Desenvolvimento: sobe a API (porta 5001, recarrega ao salvar) e o app do Vite
// na porta do PORT (5000 no Replit), com /api e /e/ apontando para a API.
import { spawn } from "node:child_process";

const portaDoApp = process.env.PORT ?? "5000";
const portaDaApi = process.env.PORTA_DA_API ?? "5001";
const filhos = [
  spawn("npx", ["tsx", "watch", "server/index.ts"], { stdio: "inherit", env: { ...process.env, PORT: portaDaApi } }),
  spawn("npx", ["vite", "--host", "0.0.0.0", "--port", portaDoApp, "--strictPort"], { stdio: "inherit", env: { ...process.env, PORTA_DA_API: portaDaApi } }),
];
const encerrar = () => filhos.forEach((f) => f.kill());
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
filhos.forEach((f) => f.on("exit", (codigo) => { if (codigo) { encerrar(); process.exit(codigo); } }));
