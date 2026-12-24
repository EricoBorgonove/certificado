import { useState } from "react";
import { Button, Field, Panel } from "@borgonove/ui";
import { formatDate } from "../text";

/** Today in the visitor's time zone, as YYYY-MM-DD. */
function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Roll call of a course: one per day. A saved day can be opened and corrected. */
export default function RollCall({ course, participants, classes, busy, run }) {
  const [date, setDate] = useState(today);
  // Marks not saved yet, by date.
  const [edits, setEdits] = useState({});
  const people = participants.filter((person) => person.status === "enrolled" || person.status === "finished");
  const saved = classes.find((day) => day.date === date);
  const present = new Set(edits[date] ?? saved?.present ?? []);
  const count = people.filter((person) => present.has(person.id)).length;
  const complete = people.filter((person) => person.status === "enrolled" && classes.every((day) => day.present.includes(person.id))).length;

  function mark(ids) {
    setEdits((current) => ({ ...current, [date]: ids }));
  }
  function toggle(id, checked) {
    mark(checked ? [...present, id] : [...present].filter((item) => item !== id));
  }
  const forget = () => setEdits((current) => ({ ...current, [date]: undefined }));

  async function save(event) {
    event.preventDefault();
    const result = await run(
      `cursos/${course.id}/chamada`,
      { method: "PUT", body: { date, present: [...present] } },
      () => `Chamada de ${formatDate(date)} salva: ${count} de ${people.length} presentes.`,
    );
    if (result.ok) forget();
  }

  async function remove() {
    const result = await run(`cursos/${course.id}/chamada/${date}`, { method: "DELETE" }, () => `Chamada de ${formatDate(date)} apagada.`);
    if (result.ok) forget();
  }

  return (
    <Panel title="Chamada">
      {people.length === 0 ? (
        <p className="ui-muted">A chamada mostra os alunos matriculados e finalizados. Ainda não há nenhum neste curso.</p>
      ) : (
        <form className="grid gap-5" onSubmit={save}>
          <div className="max-w-xs">
            <Field label="Dia da aula" type="date" value={date} max={today()} required onChange={(event) => setDate(event.target.value)} />
          </div>
          {classes.length > 0 && (
            <div className="ui-actions">
              <span className="ui-muted">Chamadas salvas:</span>
              {classes.map((day) => (
                <button key={day.date} type="button" className="py-2 underline" aria-pressed={day.date === date} onClick={() => setDate(day.date)}>
                  {formatDate(day.date)}
                </button>
              ))}
            </div>
          )}
          <fieldset className="grid gap-1" disabled={busy}>
            <legend className="mb-2 font-semibold">{count} de {people.length} presentes{saved ? "" : " (chamada ainda não salva)"}</legend>
            {people.map((person) => (
              <label key={person.id} className="flex cursor-pointer items-center gap-3 py-2">
                <input type="checkbox" className="h-6 w-6" checked={present.has(person.id)} onChange={(event) => toggle(person.id, event.target.checked)} />
                {person.name}
              </label>
            ))}
          </fieldset>
          <div className="ui-actions">
            <Button type="submit" disabled={busy || !date}>Salvar chamada</Button>
            <Button variant="secondary" disabled={busy} onClick={() => mark(people.map((person) => person.id))}>Marcar todos</Button>
            {saved && <Button variant="secondary" disabled={busy} onClick={remove}>Apagar esta chamada</Button>}
          </div>
        </form>
      )}
      {classes.length > 0 && (
        <div className="ui-actions">
          <Button
            variant="secondary"
            disabled={busy || complete === 0}
            onClick={() => run(`cursos/${course.id}/finalizar`, { method: "POST" }, () => (complete === 1 ? "1 aluno finalizado." : `${complete} alunos finalizados.`))}
          >
            Finalizar quem teve 100% de presença
          </Button>
          <p className="ui-muted">Faça isso depois da última aula. Para os demais, mude a situação na lista de alunos.</p>
        </div>
      )}
    </Panel>
  );
}
