import { useId, useState } from "react";
import { Button, Field, Notice, Textarea } from "@borgonove/ui";
import CourseDays from "./CourseDays";

const EMPTY = {
  name: "",
  completion_text: "pela conclusão do",
  place: "Manaus (AM)",
  hours: "",
  content: "",
  instructor_name: "Érico Borgonove",
  instructor_role: "Instrutor, Borgonove Tech",
  code_prefix: "",
};

const FIRST_DAY = { date: "", start: "08:00", end: "17:00" };

/** What the form starts with. Days saved before there were times come with them empty. */
function daysToEdit(days) {
  return days?.length ? days.map(({ date, start, end }) => ({ date, start: start ?? "", end: end ?? "" })) : [FIRST_DAY];
}

/** "Imersão em Escrita Científica com IA" -> "IEC" */
function prefixFrom(name) {
  const initials = name
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/)
    .filter((word) => word.length > 3)
    .map((word) => word[0].toUpperCase())
    .join("")
    .slice(0, 8);
  return initials.length >= 2 ? initials : "CERT";
}

export default function CourseForm({ course, days, onSave, submitLabel }) {
  const [form, setForm] = useState(() => ({ ...EMPTY, ...course, days: daysToEdit(days) }));
  const [prefixTouched, setPrefixTouched] = useState(Boolean(course));
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const contentId = useId();

  function change(field) {
    return (event) => {
      const { value } = event.target;
      if (field === "code_prefix") setPrefixTouched(true);
      setStatus(null);
      setForm((current) => ({
        ...current,
        [field]: value,
        ...(field === "name" && !prefixTouched ? { code_prefix: value ? prefixFrom(value) : "" } : {}),
      }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const result = await onSave({ ...form, hours: Number(form.hours) });
    setSaving(false);
    setStatus(result.ok ? { text: "Curso salvo." } : { tone: "error", text: result.message });
  }

  const field = (name, label, props = {}) => (
    <Field label={label} value={form[name]} onChange={change(name)} required {...props} />
  );

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      {field("name", "Nome do curso", { maxLength: 160 })}
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {field("completion_text", "Frase antes do nome do curso", { maxLength: 80, hint: "Por exemplo: pela conclusão da" })}
        {field("place", "Local", { maxLength: 80 })}
        {field("hours", "Carga horária (horas)", { type: "number", min: 1, max: 1000, step: 1 })}
        {field("instructor_name", "Quem assina", { maxLength: 120 })}
        {field("instructor_role", "Cargo de quem assina", { maxLength: 120 })}
        {field("code_prefix", "Prefixo do código", { maxLength: 8, hint: "Vale para os próximos certificados emitidos." })}
      </div>
      <CourseDays
        days={form.days}
        onChange={(next) => {
          setStatus(null);
          setForm((current) => ({ ...current, days: next }));
        }}
      />
      <div className="ui-field">
        <label htmlFor={contentId}>Conteúdo do curso</label>
        <Textarea id={contentId} rows={3} maxLength={600} value={form.content} onChange={change("content")} aria-describedby={`${contentId}-help`} />
        <p id={`${contentId}-help`} className="ui-muted">Aparece no certificado depois de “Conteúdo:”. Em branco, a linha não é impressa.</p>
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <Button type="submit" disabled={saving} className="w-fit">{saving ? "Salvando…" : submitLabel}</Button>
    </form>
  );
}
