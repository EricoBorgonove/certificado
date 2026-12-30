import { createHash } from "node:crypto";

const RANGE_URL = "https://api.pwnedpasswords.com/range/";

/**
 * Returns isLeaked(password) -> boolean, checked with Pwned Passwords.
 *
 * Only the first 5 characters of the SHA-1 leave the server: the service answers
 * with every known hash that starts with them, and the comparison is done here. If
 * it does not answer, the password goes on and the error is logged: the other rules
 * still apply, and a failure there must not stop the sign-up.
 */
export function createLeakChecker({ fetchImpl = globalThis.fetch, timeoutMs = 3000, logError }) {
  return async function isLeaked(password) {
    const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
    try {
      const response = await fetchImpl(RANGE_URL + hash.slice(0, 5), {
        // With padding, the size of the answer does not tell which range was asked.
        headers: { "Add-Padding": "true", "User-Agent": "password-check" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const lines = (await response.text()).split(/\r?\n/);
      // SUFFIX:COUNT. The padding lines have a count of 0.
      return lines.some((line) => {
        const [suffix, count] = line.split(":");
        return suffix === hash.slice(5) && Number(count) > 0;
      });
    } catch (error) {
      logError(error, "Falha ao consultar as senhas vazadas; a senha seguiu sem essa verificação");
      return false;
    }
  };
}
