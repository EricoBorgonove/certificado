import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, Field, Notice } from "@borgonove/ui";
import { useCertificatesApi } from "./useCertificatesApi";

const SUFFIX = " (cópia)";

/** Creates another course from this one, with all its content and without the students. */
export default function CloneCourse({ course, days }) {
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", date: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selfPaced = Boolean(course.self_paced);

  function show() {
    setForm({ name: course.name.slice(0, 160 - SUFFIX.length) + SUFFIX, date: "" });
    setError("");
    setOpen(true);
  }

  async function clone(event) {
    event.preventDefault();
    setBusy(true);
    const result = await api(`cursos/${course.id}/clonar`, { method: "POST", body: selfPaced ? { name: form.name } : form });
    setBusy(false);
    if (result.ok) navigate(`/admin/cursos/${result.data.course.id}`, { state: { notice: "Curso clonado. Confira os dados e a página de inscrição antes de abrir." } });
    else setError(result.message);
  }

  return (
    <>
      <Button variant="secondary" onClick={show}>Clonar curso</Button>
      {open && (
        <Dialog open title="Clonar este curso?" onClose={() => setOpen(false)}>
          <form className="grid gap-5" onSubmit={clone} onChange={() => setError("")}>
            <p className="ui-muted">
              {selfPaced
                ? "O novo curso leva os dados e todo o conteúdo. Os alunos não vão junto, e as inscrições começam fechadas."
                : "O novo curso leva os dados, a assinatura, a página de inscrição e todo o conteúdo. Alunos, chamadas e certificados não vão junto. Ele começa com as inscrições fechadas e fora da página inicial do site."}
            </p>
            <Field label="Nome do novo curso" value={form.name} maxLength={160} required autoFocus onChange={(event) => setForm({ ...form, name: event.target.value })} />
            {!selfPaced && (
              <Field
                label={days.length > 1 ? "Data do primeiro dia" : "Data do curso"}
                hint={days.length > 1 ? "Os outros dias mantêm o mesmo intervalo. Os horários são os mesmos, e você muda depois." : "O horário é o mesmo, e você muda depois."}
                type="date"
                value={form.date}
                required
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
            )}
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" className="w-fit" disabled={busy}>{busy ? "Clonando…" : "Clonar curso"}</Button>
          </form>
        </Dialog>
      )}
    </>
  );
}
