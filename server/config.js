const isTrue = (value) => ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());

/** Reads the configuration from environment variables (see .env.example). */
export function readConfig(env = process.env) {
  const smtpPort = Number(env.SMTP_PORT || 465);
  return {
    production: env.NODE_ENV === "production",
    port: Number(env.PORT || 3000),
    host: env.HOST || "0.0.0.0",
    // Proxies that may tell the visitor's IP. Default: private networks,
    // where Dokploy's Traefik is.
    trustProxy: env.TRUST_PROXY || "loopback,linklocal,uniquelocal",
    publicUrl: (env.CERTIFICATES_URL || "https://certificados.borgonove.com").replace(/\/+$/, ""),
    // Same variables as the site. Without user and password, sending is off.
    smtp: {
      host: env.SMTP_HOST || "mail.borgonove.com",
      port: smtpPort,
      // 465 = TLS from the start; 587 = STARTTLS, required in index.js.
      secure: env.SMTP_SECURE ? isTrue(env.SMTP_SECURE) : smtpPort === 465,
      user: env.SMTP_USER || "",
      pass: env.SMTP_PASS || "",
    },
    mail: {
      from: env.MAIL_FROM || env.SMTP_USER || "",
      replyTo: env.MAIL_TO || env.MAIL_FROM || env.SMTP_USER || "",
    },
    linkedinOrganizationId: env.LINKEDIN_ORGANIZATION_ID || "",
  };
}
