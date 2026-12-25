// The menu's search reads its index from the site (/busca/*.json).
const SITE = "https://www.borgonove.com https://borgonove.com https://borgonove.tech";

// The check that the visitor is not a robot, in the login and in the sign-up.
const TURNSTILE = "https://challenges.cloudflare.com";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' ${TURNSTILE}`,
  `frame-src ${TURNSTILE}`,
  `connect-src 'self' ${TURNSTILE} ${SITE}`,
  // https: for the images pasted in the text of a course, as in the blog.
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function securityHeaders({ production }) {
  const headers = {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  };
  if (production) headers["Strict-Transport-Security"] = "max-age=31536000";
  return headers;
}

function hostOf(value) {
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Accepts the request when its Origin (or, without it, its Referer) is the
 * site itself or one of the configured origins.
 */
export function isAllowedOrigin(headers, { allowedOrigins = [] } = {}) {
  const source = headers.origin || headers.referer;
  const sourceHost = source ? hostOf(source) : null;
  if (!sourceHost) return false;

  const requestHost = String(headers["x-forwarded-host"] || headers.host || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (sourceHost === requestHost) return true;

  return allowedOrigins.some((origin) => hostOf(origin) === sourceHost);
}
