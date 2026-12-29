/** Rules of the student's password, checked by the server and shown while typing. */
export const PASSWORD_MIN = 10;
// bcrypt ignores what comes after.
const PASSWORD_MAX_BYTES = 72;
// What has to be left once the parts that are easy to guess are taken out.
const MIN_OWN_CHARACTERS = 4;

const COMMON_WORDS = [
  "password", "senha", "minha", "mudar", "trocar", "admin", "teste", "acesso", "aluno", "iloveyou", "teamo", "deus", "jesus", "amor", "abc",
  "brasil", "manaus", "amazonas", "flamengo", "corinthians", "palmeiras", "vasco", "borgonove", "certificado", "imersao",
];
const SEQUENCES = ["01234567890", "abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjkl", "zxcvbnm", "1q2w3e4r5t6y", "a1b2c3d4e5"];
const RUNS = [...SEQUENCES, ...SEQUENCES.map((text) => [...text].reverse().join(""))];
const DATES = /(0[1-9]|[12]\d|3[01])[/.-]?(0[1-9]|1[0-2])[/.-]?(19|20)\d\d|(19|20)\d\d/g;

const plain = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The parts of the name and of the e-mail, and the numbers of the student. */
function personalParts(student) {
  const { name, email, cpf, phone } = student ?? {};
  const words = plain(`${name ?? ""} ${String(email ?? "").split("@")[0]}`).split(/[^a-z0-9]+/);
  const numbers = [cpf, phone].map((value) => String(value ?? "").replace(/\D/g, "")).flatMap((digits) => [digits, digits.slice(-9), digits.slice(-8)]);
  return [...words, ...numbers].filter((part) => part.length >= 3);
}

/** Takes out the runs of 3 or more characters of a sequence: 123, cba, qwerty. */
function withoutRuns(text) {
  let rest = "";
  for (let i = 0; i < text.length; ) {
    let size = 0;
    for (let end = i + 3; end <= text.length && RUNS.some((run) => run.includes(text.slice(i, end))); end += 1) size = end - i;
    rest += size ? " " : text[i];
    i += size || 1;
  }
  return rest;
}

function isEasy(password, student) {
  let rest = plain(password);
  const parts = [...COMMON_WORDS, ...personalParts(student)].sort((a, b) => b.length - a.length);
  for (const part of parts) rest = rest.replaceAll(part, " ");
  rest = withoutRuns(rest.replace(DATES, " ")).replace(/[^\p{L}\p{N}]/gu, "");
  return new Set(rest).size < MIN_OWN_CHARACTERS;
}

/** Each rule as true or false. `student` ({ name, email, cpf, phone }) is optional. */
export function checkPassword(password, student) {
  return {
    length: [...password].length >= PASSWORD_MIN,
    mix: /\p{L}/u.test(password) && /\p{N}/u.test(password),
    strong: password !== "" && !isEasy(password, student),
  };
}

/** The error code of the first rule that is not met, or null. */
export function passwordError(password, student) {
  // First: the other checks do not have to read a text of any size.
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return "SENHA_LONGA";
  const { length, mix, strong } = checkPassword(password, student);
  if (!length) return "SENHA_CURTA";
  if (!mix) return "SENHA_SEM_MISTURA";
  return strong ? null : "SENHA_FRACA";
}
