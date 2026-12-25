/** Whether the typed text is the name of the course, whatever the case and the spaces. */
export function isCourseName(typed, name) {
  const clean = (value) => String(value ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
  return clean(typed) === clean(name);
}
