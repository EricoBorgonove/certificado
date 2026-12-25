import { useId, useState } from "react";
import { Button, Field, Textarea, Toast } from "@borgonove/ui";

/** Data of a self-paced course: no dates, roll call or certificate. */
export default function SelfPacedForm({ course, onSave, submitLabel }) {
  const [form, setForm] = useState({ name: course?.name ?? "", content: course?.content ?? "" });
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const contentId = useId();

  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const result = await onSave({ ...form, self_paced: true });
    setSaving(false);
    setStatus(result.ok ? { text: "Curso salvo." } : { tone: "error", text: result.message });
  }

  return (
    <form className="grid gap-5" onSubmit={submit}>
      <Field label="Nome do curso" value={form.name} onChange={change("name")} maxLength={160} required />
      <div className="ui-field">
        <label htmlFor={contentId}>Sobre o curso</label>
        <Textarea id={contentId} rows={3} maxLength={600} value={form.content} onChange={change("content")} aria-describedby={`${contentId}-help`} />
        <p id={`${contentId}-help`} className="ui-muted">Aparece na página de inscrição, para quem ainda não entrou no curso.</p>
      </div>
      <Toast notice={status} onClose={() => setStatus(null)} />
      <Button type="submit" disabled={saving} className="w-fit">{saving ? "Salvando…" : submitLabel}</Button>
    </form>
  );
}
