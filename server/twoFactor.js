import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { safeEqual } from "./auth.js";

// Two-step verification of the admin login: the code of an authenticator app
// (TOTP, RFC 6238: SHA-1, 6 digits, 30 seconds) or a recovery code, which
// works once. Copied from the site: change both.

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;
// No 0/O, 1/I/L: the recovery codes are typed by hand.
const RECOVERY_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const RECOVERY_LENGTH = 10;
const RECOVERY_COUNT = 8;

export function toBase32(bytes) {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{1,5}/g).map((group) => BASE32[parseInt(group.padEnd(5, "0"), 2)]).join("");
}

function fromBase32(text) {
  const bits = [...text].map((char) => BASE32.indexOf(char).toString(2).padStart(5, "0")).join("");
  return Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
}

export function createSecret() {
  return toBase32(randomBytes(20));
}

export function totpAt(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const offset = digest.at(-1) & 0x0f;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export const stepAt = (nowMs) => Math.floor(nowMs / STEP_MS);

/** The step whose code this is, with one step of tolerance for the clock, or null. */
export function findStep(secret, code, nowMs) {
  const current = stepAt(nowMs);
  return [current, current - 1, current + 1].find((step) => safeEqual(totpAt(secret, step), code)) ?? null;
}

const clean = (code) => String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
const hashRecovery = (code) => createHash("sha256").update(clean(code)).digest("hex");

/** Codes to show once, and the hashes to store. */
export function createRecoveryCodes() {
  const codes = Array.from({ length: RECOVERY_COUNT }, () => {
    let code = "";
    for (let i = 0; i < RECOVERY_LENGTH; i += 1) code += RECOVERY_ALPHABET[randomInt(RECOVERY_ALPHABET.length)];
    return `${code.slice(0, 5)}-${code.slice(5)}`;
  });
  return { codes, hashes: codes.map(hashRecovery) };
}

/**
 * Second step of the login of a user whose password is right: "ok" (also when
 * the user has not turned it on), "required" without a code, or "invalid".
 * Each code is accepted once.
 */
export async function checkSecondFactor(repository, userId, input, nowMs) {
  const factor = await repository.findTwoFactor(userId);
  if (!factor?.enabled_at_ms) return "ok";
  const code = clean(input);
  if (!code) return "required";

  if (/^\d{6}$/.test(code)) {
    const step = findStep(factor.secret, code, nowMs);
    return step !== null && (await repository.useTwoFactorStep(userId, step)) ? "ok" : "invalid";
  }
  const hash = hashRecovery(code);
  if (!factor.recovery_hashes.includes(hash)) return "invalid";
  const left = factor.recovery_hashes.filter((item) => item !== hash);
  return (await repository.replaceRecoveryHashes(userId, factor.recovery_hashes, left)) ? "ok" : "invalid";
}
