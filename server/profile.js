import { PROFILE_FIELDS } from "../shared/profile.js";
import { CertificateError, cleanText, isValidDate } from "./rules.js";

const STATES = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "));

export function isValidCpf(digits) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  return [9, 10].every((length) => {
    let sum = 0;
    for (let i = 0; i < length; i += 1) sum += Number(digits[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10 === Number(digits[length]);
  });
}

const onlyDigits = (text) => text.replace(/\D/g, "");

/** Each kind returns the value to store, or null when it is not valid. */
const PARSERS = {
  cpf: (text) => (isValidCpf(onlyDigits(text)) ? onlyDigits(text) : null),
  phone(text) {
    const digits = onlyDigits(text).replace(/^55(?=\d{10,11}$)/, "");
    return /^[1-9]\d{9,10}$/.test(digits) ? digits : null;
  },
  zip: (text) => (/^\d{8}$/.test(onlyDigits(text)) ? onlyDigits(text) : null),
  state: (text) => (STATES.has(text.toUpperCase()) ? text.toUpperCase() : null),
  date: (text, today) => (isValidDate(text) && text >= "1900-01-01" && text < today ? text : null),
};

/** `complete`: the required fields cannot be empty. Empty fields become null. */
export function normalizeProfile(input, { today, complete = false }) {
  const profile = {};
  for (const { key, kind, required, maxLength } of PROFILE_FIELDS) {
    const text = cleanText(input?.[key]);
    if (!text) {
      if (complete && required) throw new CertificateError("CAMPO_OBRIGATORIO", 400, key);
      profile[key] = null;
      continue;
    }
    if (!kind && text.length > maxLength) throw new CertificateError("TEXTO_LONGO", 400, key);
    profile[key] = kind ? PARSERS[kind](text, today) : text;
    if (!profile[key]) throw new CertificateError("VALOR_INVALIDO", 400, key);
  }
  return profile;
}
