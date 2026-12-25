import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, Field, Notice, Panel } from "@borgonove/ui";
import { isCourseName } from "../../shared/course.js";
import { useCertificatesApi } from "./useCertificatesApi";

/** Deletes the course after a confirmation; with students, the name has to be typed. */
export default function DeleteCourse({ course, participants, classes, content }) {
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = participants.length;
  const hasCertificates = participants.some((person) => person.code);

  const erased = [
    total > 0 && (total === 1 ? "a matrícula de 1 aluno" : `as matrículas de ${total} alunos`),
    classes.length > 0 && (classes.length === 1 ? "a chamada de 1 dia" : `as chamadas de ${classes.length} dias`),
    content.items > 0 && (content.items === 1 ? "1 item do conteúdo" : `${content.items} itens do conteúdo`),
    "a página de inscrição",
  ].filter(Boolean);

  function show() {
    setName("");
    setError("");
    setOpen(true);
  }

  async function remove(event) {
    event.preventDefault();
    setBusy(true);
    const result = await api(`cursos/${course.id}`, { method: "DELETE", body: { name } });
    setBusy(false);
    if (result.ok) navigate("/admin", { replace: true, state: { deleted: course.name } });
    else setError(result.message);
  }

  return (
    <Panel title="Excluir curso">
      <p className="ui-muted">
        {hasCertificates
          ? "Este curso já tem certificado emitido e não pode ser excluído, porque a página de validação depende dele. Para tirar o curso do ar, feche as inscrições e oculte da página inicial."
          : "Apaga o curso e tudo o que está nele. Os alunos continuam no cadastro."}
      </p>
      {!hasCertificates && <Button variant="secondary" className="w-fit" onClick={show}>Excluir curso</Button>}
      {open && (
        <Dialog open title="Excluir este curso?" onClose={() => setOpen(false)}>
          <form className="grid gap-5" onSubmit={remove} onChange={() => setError("")}>
            <p className="font-semibold">{course.name}</p>
            <p className="ui-muted">Também saem: {new Intl.ListFormat("pt-BR").format(erased)}. Os alunos continuam no cadastro. A exclusão não pode ser desfeita.</p>
            {total > 0 && <Field label="Digite o nome do curso para confirmar" value={name} required autoComplete="off" onChange={(event) => setName(event.target.value)} />}
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" className="w-fit" disabled={busy || (total > 0 && !isCourseName(name, course.name))}>{busy ? "Excluindo…" : "Excluir de vez"}</Button>
          </form>
        </Dialog>
      )}
    </Panel>
  );
}
