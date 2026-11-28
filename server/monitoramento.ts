// Erros em produção vão para o Sentry. Sem SENTRY_DSN, nada é enviado (dev e testes).
import * as Sentry from "@sentry/node";

export const sentryLigado = Boolean(process.env.SENTRY_DSN);

if (sentryLigado) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.AMBIENTE ?? "producao", // "homologacao" no Repl de homologação
    tracesSampleRate: 0,
    // Não manda corpo de requisição, cookie nem cabeçalho: lá tem senha, token de link e dado do time.
    sendDefaultPii: false,
    beforeSend(evento) {
      if (evento.request) {
        delete evento.request.data;
        delete evento.request.cookies;
        delete evento.request.headers;
      }
      return evento;
    },
  });
}

export function registrarErro(erro: unknown) {
  if (sentryLigado) Sentry.captureException(erro);
}
