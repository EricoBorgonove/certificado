/**
 * The personal data of a student. This list drives the form, the validation
 * and the columns: to make a field required, change `required`; to add one,
 * include it here and its column in STUDENT_COLUMNS (server/repository.js).
 * `required` applies to the student; the admin may save an incomplete record.
 */
export const PROFILE_FIELDS = [
  { key: "cpf", kind: "cpf", label: { pt: "CPF", en: "CPF" }, required: true, inputMode: "numeric", autoComplete: "off", maxLength: 14 },
  { key: "phone", kind: "phone", label: { pt: "Telefone com DDD", en: "Phone with area code" }, required: true, type: "tel", autoComplete: "tel", maxLength: 20 },
  { key: "birth_date", kind: "date", label: { pt: "Data de nascimento", en: "Date of birth" }, type: "date", autoComplete: "bday" },
  { key: "phone2", kind: "phone", label: { pt: "Segundo telefone", en: "Second phone" }, type: "tel", autoComplete: "off", maxLength: 20 },
  { key: "zip", kind: "zip", label: { pt: "CEP", en: "Postal code" }, inputMode: "numeric", autoComplete: "postal-code", maxLength: 9 },
  { key: "street", label: { pt: "Rua ou avenida", en: "Street" }, autoComplete: "address-line1", maxLength: 160 },
  { key: "number", label: { pt: "Número", en: "Number" }, autoComplete: "off", maxLength: 20 },
  { key: "complement", label: { pt: "Complemento", en: "Apartment, suite" }, autoComplete: "address-line2", maxLength: 80 },
  { key: "district", label: { pt: "Bairro", en: "District" }, autoComplete: "address-level3", maxLength: 80 },
  { key: "city", label: { pt: "Cidade", en: "City" }, autoComplete: "address-level2", maxLength: 80 },
  { key: "state", kind: "state", label: { pt: "Estado (sigla)", en: "State (abbreviation)" }, autoComplete: "address-level1", maxLength: 2 },
  { key: "institution", label: { pt: "Instituição de ensino", en: "School or university" }, autoComplete: "organization", maxLength: 120 },
  { key: "study", label: { pt: "Curso e nível", en: "Degree and level" }, hint: { pt: "Por exemplo: Biologia, mestrado.", en: "For example: Biology, master's." }, autoComplete: "off", maxLength: 120 },
  { key: "food_restriction", label: { pt: "Restrição alimentar", en: "Dietary restriction" }, hint: { pt: "Para os cursos com refeição.", en: "For courses with a meal." }, autoComplete: "off", maxLength: 200 },
];

export function isProfileComplete(student) {
  return Boolean(student.accepted_at) && PROFILE_FIELDS.every(({ key, required }) => !required || student[key]);
}

/** Stored as digits, shown with punctuation. */
export function formatValue(kind, value) {
  const text = value ?? "";
  if (kind === "cpf") return text.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  if (kind === "phone") return text.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
  if (kind === "zip") return text.replace(/^(\d{5})(\d{3})$/, "$1-$2");
  return text;
}
