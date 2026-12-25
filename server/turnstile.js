const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
// The problem is the configuration or Cloudflare itself, not the visitor.
const SERVICE_ERRORS = new Set(["missing-input-secret", "invalid-input-secret", "internal-error"]);

/**
 * Returns verifyHuman(token, ip) -> boolean, checked with Cloudflare Turnstile.
 *
 * Without a secret the check is off. If Cloudflare does not answer, or refuses
 * the secret, the request goes on and the error is logged: the attempt limits
 * still apply, and a failure there must not lock everyone out.
 */
export function createTurnstileVerifier({ secret, fetchImpl = globalThis.fetch, timeoutMs = 8000, logError }) {
  if (!secret) return async () => true;

  return async function verifyHuman(token, ip) {
    if (typeof token !== "string" || !token || token.length > 2048) return false;
    try {
      const response = await fetchImpl(VERIFY_URL, {
        method: "POST",
        body: new URLSearchParams({ secret, response: token, ...(ip && { remoteip: ip }) }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const result = await response.json();
      if (result.success === true) return true;
      const problem = result["error-codes"]?.find((code) => SERVICE_ERRORS.has(code));
      if (!problem && response.status < 500) return false;
      logError(new Error(problem ?? `HTTP ${response.status}`), "O Turnstile não verificou o acesso; a requisição seguiu sem ele");
    } catch (error) {
      logError(error, "Falha ao consultar o Turnstile; a requisição seguiu sem ele");
    }
    return true;
  };
}
