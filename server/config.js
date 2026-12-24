/** Reads the configuration from environment variables (see .env.example). */
export function readConfig(env = process.env) {
  return {
    production: env.NODE_ENV === "production",
    port: Number(env.PORT || 3000),
    host: env.HOST || "0.0.0.0",
    // Proxies that may tell the visitor's IP. Default: private networks,
    // where Dokploy's Traefik is.
    trustProxy: env.TRUST_PROXY || "loopback,linklocal,uniquelocal",
    publicUrl: (env.CERTIFICATES_URL || "https://certificados.borgonove.com").replace(/\/+$/, ""),
    linkedinOrganizationId: env.LINKEDIN_ORGANIZATION_ID || "",
  };
}
