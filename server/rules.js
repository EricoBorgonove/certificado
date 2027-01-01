import { randomInt } from "node:crypto";
import { passwordError } from "../shared/password.js";

export class CertificateError extends Error {
  constructor(code, status = 400, field) {
    super(code);
    this.code = code;
    this.status = status;
    this.field = field;
  }
}

// No 0/O, 1/I/L: the code is also typed by hand from the printed page.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_RANDOM_LENGTH = 6;
export const CODE_PATTERN = /^[A-Z0-9]{2,8}-\d{4}-[A-Z0-9]{6}$/;

/**
 * IEC-2027-7K4M9Q. The last part is random, not a sequence: with
 * consecutive numbers anyone could list the names of the whole class.
 */
export function createCode(prefix, eventDate) {
  let random = "";
  for (let i = 0; i < CODE_RANDOM_LENGTH; i += 1) random += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${prefix}-${eventDate.slice(0, 4)}-${random}`;
}

/** K7M4-9QTX: sent by e-mail to create a password. Long enough to last days. */
export function createAccessCode() {
  let code = "";
  for (let i = 0; i < 8; i += 1) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Without hyphen, spaces or case, as it may be typed. */
export function normalizeAccessCode(value) {
  return String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
}

/** The code as stored, or null when it cannot be one. */
export function normalizeCode(value) {
  const code = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s\u2010-\u2015]+/g, (match) => (/^\s+$/.test(match) ? "" : "-"));
  return CODE_PATTERN.test(code) ? code : null;
}

export function parseId(value) {
  const id = typeof value === "number" ? value : /^\d{1,10}$/.test(String(value ?? "")) ? Number(value) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function cleanText(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/\p{Cc}+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const TEXT_LIMITS = {
  name: 160,
  completion_text: 80,
  place: 80,
  content: 600,
  instructor_name: 120,
  instructor_role: 120,
};
const OPTIONAL = new Set(["content"]);

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_DAYS = 100;

/** The class days in order, each with its own times: [{ date, start, end }]. */
function normalizeDays(input) {
  const days = (Array.isArray(input) ? input : []).map((day) => ({
    date: String(day?.date ?? ""),
    start: String(day?.start ?? ""),
    end: String(day?.end ?? ""),
  }));
  if (days.length === 0 || days.length > MAX_DAYS || !days.every(({ date }) => isValidDate(date))) throw new CertificateError("DATA_INVALIDA", 400, "days");
  if (new Set(days.map(({ date }) => date)).size < days.length) throw new CertificateError("DIA_REPETIDO", 400, "days");
  if (!days.every(({ start, end }) => TIME_PATTERN.test(start) && TIME_PATTERN.test(end) && start < end)) throw new CertificateError("HORARIO_INVALIDO", 400, "days");
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

/** The class days before a change. Those of an older course may have no times. */
export function parsePreviousDays(input) {
  const days = (Array.isArray(input) ? input : []).map((day) => ({ date: String(day?.date ?? ""), start: day?.start || null, end: day?.end || null }));
  const isTime = (time) => time === null || TIME_PATTERN.test(time);
  if (days.length === 0 || days.length > MAX_DAYS || !days.every((day) => isValidDate(day.date) && isTime(day.start) && isTime(day.end))) throw new CertificateError("DATA_INVALIDA", 400, "previous");
  return days;
}

/** The class days of a cloned course: the same times and intervals, from another first date. */
export function shiftDays(days, firstDate) {
  if (!isValidDate(String(firstDate ?? ""))) throw new CertificateError("DATA_INVALIDA", 400, "date");
  const offset = Date.parse(firstDate) - Date.parse(days[0].date);
  return days.map((day) => ({ ...day, date: new Date(Date.parse(day.date) + offset).toISOString().slice(0, 10) }));
}

/** A self-paced course has only the name and what it is about; the rest is printed on certificates. */
function normalizeSelfPaced(input) {
  const course = { completion_text: "", place: "", hours: 0, instructor_name: "", instructor_role: "", code_prefix: "", event_date: null, days: [], self_paced: 1 };
  course.name = cleanText(input?.name);
  course.content = cleanText(input?.content);
  if (!course.name) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "name");
  for (const field of ["name", "content"]) if (course[field].length > TEXT_LIMITS[field]) throw new CertificateError("TEXTO_LONGO", 400, field);
  return course;
}

export function normalizeCourse(input, { selfPaced = false } = {}) {
  if (selfPaced) return normalizeSelfPaced(input);
  const course = { self_paced: 0 };
  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    course[field] = cleanText(input?.[field]);
    if (!course[field] && !OPTIONAL.has(field)) throw new CertificateError("CAMPO_OBRIGATORIO", 400, field);
    if (course[field].length > limit) throw new CertificateError("TEXTO_LONGO", 400, field);
  }
  course.days = normalizeDays(input?.days);
  course.event_date = course.days[0].date;
  course.hours = Number(input?.hours);
  if (!Number.isInteger(course.hours) || course.hours < 1 || course.hours > 1000) {
    throw new CertificateError("CARGA_INVALIDA", 400, "hours");
  }
  course.code_prefix = cleanText(input?.code_prefix).toUpperCase();
  if (!/^[A-Z0-9]{2,8}$/.test(course.code_prefix)) throw new CertificateError("PREFIXO_INVALIDO", 400, "code_prefix");
  return course;
}

const SIGNUP_LIMITS = { schedule: 160, address: 200, price: 120, signup_note: 300 };

/** The texts of the sign-up page. To open it, the place and the price are required, and the times when the days have none. A self-paced course needs none of them. */
export function normalizeSignup(input, { hasTimes = false, selfPaced = false } = {}) {
  const optional = new Set(selfPaced ? Object.keys(SIGNUP_LIMITS) : ["signup_note", ...(hasTimes ? ["schedule"] : [])]);
  const signup = { signup_open: input?.signup_open === true ? 1 : 0 };
  for (const [field, limit] of Object.entries(SIGNUP_LIMITS)) {
    signup[field] = cleanText(input?.[field]);
    if (signup[field].length > limit) throw new CertificateError("TEXTO_LONGO", 400, field);
    if (signup.signup_open && !signup[field] && !optional.has(field)) throw new CertificateError("CAMPO_OBRIGATORIO", 400, field);
  }
  return signup;
}

export function normalizeName(value) {
  const name = cleanText(value);
  if (!name) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "name");
  if (name.length > 120) throw new CertificateError("TEXTO_LONGO", 400, "name");
  return name;
}

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/** The address in lower case, or null when there is none. */
export function normalizeEmail(value) {
  const email = cleanText(value).toLowerCase();
  if (!email) return null;
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw new CertificateError("EMAIL_INVALIDO", 400, "email");
  return email;
}

/** One line of the pasted list: the name and, after it, the e-mail (optional). */
export function parseStudentLine(line) {
  const text = cleanText(line);
  const found = text.split(/[\s,;<>]+/).find((part) => part.includes("@"));
  const name = found ? text.replace(found, "").replace(/[\s,;<>]+$/, "") : text;
  return { name: normalizeName(name), email: normalizeEmail(found) };
}

/** The answer about receiving news, which has to be given by the student. */
export function normalizeNews(value) {
  if (typeof value !== "boolean") throw new CertificateError("NOVIDADES_OBRIGATORIO", 400, "news");
  return value;
}

/** The stored answer as true, false or, when it was not asked yet, null. */
export function toAnswer(stored) {
  return stored === null || stored === undefined ? null : Boolean(stored);
}

export function normalizeStatus(value) {
  if (!["pending", "enrolled", "canceled", "finished"].includes(value)) throw new CertificateError("SITUACAO_INVALIDA", 400, "status");
  return value;
}

/** The new password as typed; the rules are in shared/password.js. `student` also refuses the personal data. */
export function normalizePassword(value, student) {
  const password = typeof value === "string" ? value : "";
  const error = passwordError(password, student);
  if (error) throw new CertificateError(error, 400, "password");
  return password;
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SIGNATURE_MAX_BYTES = 400 * 1024;

/** Base64 of a PNG up to 400 KB and 2000 px, or null to remove the signature. */
export function parseSignature(value) {
  if (value === null) return null;
  const image = Buffer.from(String(value ?? ""), "base64");
  const isPng = image.length > 33 && image.subarray(0, 8).equals(PNG_MAGIC);
  if (!isPng || image.length > SIGNATURE_MAX_BYTES || image.readUInt32BE(16) > 2000 || image.readUInt32BE(20) > 2000) {
    throw new CertificateError("ASSINATURA_INVALIDA", 400, "signature");
  }
  return image;
}

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function longDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day === 1 ? "1º" : day} de ${MONTHS[month - 1]} de ${year}`;
}

const WEEKDAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** "sábado, 9 de janeiro de 2027" */
export function weekdayDate(isoDate) {
  return `${WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()]}, ${longDate(isoDate)}`;
}

/** "8 a 10 de janeiro de 2027"; a single day as in longDate. */
export function longPeriod(first, last) {
  if (!last || first === last) return longDate(first);
  const [start, end] = [longDate(first), longDate(last)];
  if (first.slice(0, 7) === last.slice(0, 7)) return `${start.split(" ")[0]} a ${end}`;
  if (first.slice(0, 4) === last.slice(0, 4)) return `${start.replace(/ de \d{4}$/, "")} a ${end}`;
  return `${start} a ${end}`;
}
