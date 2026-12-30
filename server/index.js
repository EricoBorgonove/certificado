import { isIP } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";
import { buildCertificatesApp } from "./app.js";
import { readConfig } from "./config.js";
import { createAuthRepository, createPool, readDbConfig } from "./db.js";
import { addReadyCourses } from "./readyCourses.js";
import { createCertificateRepository, migrateCertificates } from "./repository.js";

const config = readConfig();
const dbConfig = readDbConfig();
const pool = dbConfig.configured ? createPool(dbConfig) : null;

const { smtp } = config;
const mailer =
  smtp.user && smtp.pass
    ? nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        // With port 587, refuse to send unless the server upgrades to TLS.
        requireTLS: !smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
        tls: { minVersion: "TLSv1.2", ...(isIP(smtp.host) ? {} : { servername: smtp.host }) },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : null;

const repository = pool ? createCertificateRepository(pool) : undefined;

const app = await buildCertificatesApp({
  distDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist"),
  publicUrl: config.publicUrl,
  linkedinOrganizationId: config.linkedinOrganizationId,
  authRepository: pool ? createAuthRepository(pool) : undefined,
  repository,
  mailer,
  mail: config.mail,
  turnstileSecret: config.turnstileSecret,
  production: config.production,
  trustProxy: config.trustProxy,
  timezone: dbConfig.timezone,
  logger: { level: config.production ? "info" : "debug" },
});

if (pool) {
  await migrateCertificates(pool);
  // Without them the rest works: a failure here never keeps the app from starting.
  await addReadyCourses(repository).then(
    (missing) => missing.length > 0 && app.log.warn({ missing }, "Lições não encontradas: ficaram sem os exercícios novos"),
    (error) => app.log.error(error, "Falha ao criar os cursos prontos"),
  );
} else app.log.warn("DB_NAME/DB_USER ausentes: a validação e o painel vão responder com erro.");

if (!config.turnstileSecret) app.log.warn("TURNSTILE_SECRET ausente: o login e o cadastro estão sem a verificação da Cloudflare.");

if (!mailer) app.log.warn("SMTP_USER/SMTP_PASS ausentes: o envio por e-mail está desligado.");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    app
      .close()
      .then(() => pool?.end())
      .then(() => process.exit(0));
  });
}

await app.listen({ port: config.port, host: config.host });
