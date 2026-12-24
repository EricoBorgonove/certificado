import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCertificatesApp } from "./app.js";
import { readConfig } from "./config.js";
import { createAuthRepository, createPool, readDbConfig } from "./db.js";
import { createCertificateRepository, migrateCertificates } from "./repository.js";

const config = readConfig();
const dbConfig = readDbConfig();
const pool = dbConfig.configured ? createPool(dbConfig) : null;

const app = await buildCertificatesApp({
  distDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist"),
  publicUrl: config.publicUrl,
  linkedinOrganizationId: config.linkedinOrganizationId,
  authRepository: pool ? createAuthRepository(pool) : undefined,
  repository: pool ? createCertificateRepository(pool) : undefined,
  production: config.production,
  trustProxy: config.trustProxy,
  timezone: dbConfig.timezone,
  logger: { level: config.production ? "info" : "debug" },
});

if (pool) await migrateCertificates(pool);
else app.log.warn("DB_NAME/DB_USER ausentes: a validação e o painel vão responder com erro.");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    app
      .close()
      .then(() => pool?.end())
      .then(() => process.exit(0));
  });
}

await app.listen({ port: config.port, host: config.host });
