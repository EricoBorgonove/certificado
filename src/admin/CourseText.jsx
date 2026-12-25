import { lazy, Suspense, useEffect, useState } from "react";
import { Button, Panel } from "@borgonove/ui";
import { COURSE_TEXT_MAX } from "../../shared/materials";

const RichTextEditor = lazy(() => import("@borgonove/ui/RichTextEditor"));
const ID = "course-text";

/** Formatted text of the course, with the same editor as the blog. */
export default function CourseText({ course, text, busy, run }) {
  const [value, setValue] = useState(text);
  const changed = value.trim() !== text;
  const tooLong = value.trim().length > COURSE_TEXT_MAX;

  useEffect(() => {
    if (!changed) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  return (
    <Panel title="Texto do curso">
      <p id={`${ID}-help`} className="ui-muted">
        {course.self_paced ? "Aparece na área do aluno para quem se inscreveu." : "Aparece na área do aluno para quem está matriculado ou finalizado. Pré-matriculados e cancelados não veem."} Selecione o texto e use os botões para formatar.
      </p>
      <span id={`${ID}-label`} className="sr-only">Texto do curso</span>
      <Suspense fallback={<p role="status">Carregando o editor…</p>}>
        <RichTextEditor id={ID} value={value} onChange={setValue} labelledBy={`${ID}-label`} describedBy={`${ID}-help`} invalid={tooLong} />
      </Suspense>
      <div className="ui-actions">
        <Button disabled={busy || !changed || tooLong} onClick={() => run(`cursos/${course.id}/texto`, { method: "PUT", body: { text: value } }, () => (value.trim() ? "Texto salvo. Os alunos do curso já podem ler." : "Texto removido."))}>Salvar texto</Button>
        <p className="ui-muted" role="status">
          {tooLong ? `O texto passou do limite de ${COURSE_TEXT_MAX.toLocaleString("pt-BR")} caracteres.` : changed ? "Há alterações não salvas." : ""}
        </p>
      </div>
    </Panel>
  );
}
