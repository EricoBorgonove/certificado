import { useState } from "react";
import { Button, Panel, Table, TableContainer } from "@borgonove/ui";
import { formatHours } from "../../shared/schedule";
import { formatDate, formatShortDate } from "../text";

/** Today in the visitor's time zone, as YYYY-MM-DD. */
function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Today's class or, without one, the first day still without a roll call. */
function initialDate(days, classes) {
  const isDone = ({ date }) => classes.some((item) => item.date === date);
  return (days.find(({ date }) => date === today()) ?? days.find((day) => !isDone(day)) ?? days.at(-1)).date;
}

/** Students by class days, with the total of each one. */
function Attendance({ people, days, classes }) {
  const rollOf = (date) => classes.find((day) => day.date === date);
  return (
    <TableContainer>
      <Table className="text-left text-sm">
        <caption className="mb-2 text-left font-semibold">Frequência</caption>
        <thead>
          <tr>
            <th className="p-3">Aluno</th>
            {days.map(({ date }) => <th key={date} className="p-3 whitespace-nowrap">{formatShortDate(date)}</th>)}
            <th className="p-3">Total</th>
          </tr>
        </thead>
        <tbody>
          {people.map((person) => {
            const count = classes.filter((day) => day.present.includes(person.id)).length;
            return (
              <tr key={person.id} className="border-t border-slate-700">
                <th scope="row" className="p-3 font-semibold">{person.name}</th>
                {days.map(({ date }) => (
                  <td key={date} className="p-3">
                    {!rollOf(date) && <span className="ui-muted" title="Sem chamada">–</span>}
                    {rollOf(date) && (rollOf(date).present.includes(person.id) ? "Presente" : <span className="ui-muted">Ausente</span>)}
                  </td>
                ))}
                <td className="p-3 whitespace-nowrap">{count} de {classes.length} ({Math.round((count / classes.length) * 100)}%)</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </TableContainer>
  );
}

/** Roll call: one per class day of the course. A saved day can be opened and corrected. */
export default function RollCall({ course, participants, days, classes, busy, run }) {
  const [chosen, setChosen] = useState(() => initialDate(days, classes));
  // Marks not saved yet, by date.
  const [edits, setEdits] = useState({});
  // The chosen day may have left the course.
  const day = days.find((item) => item.date === chosen) ?? days[0];
  const { date } = day;
  const people = participants.filter((person) => person.status === "enrolled" || person.status === "finished");
  const saved = classes.find((item) => item.date === date);
  const present = new Set(edits[date] ?? saved?.present ?? []);
  const count = people.filter((person) => present.has(person.id)).length;
  const missing = days.length - classes.length;
  const complete = people.filter((person) => person.status === "enrolled" && classes.every((item) => item.present.includes(person.id))).length;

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
    <Panel title="Chamada e frequência">
      {people.length === 0 ? (
        <p className="ui-muted">A chamada mostra os alunos matriculados e finalizados. Ainda não há nenhum neste curso.</p>
      ) : (
        <>
          {days.length > 1 && (
            <div className="flex flex-wrap gap-3" role="group" aria-label="Dia da aula">
              {days.map((item) => (
                <Button key={item.date} variant={item.date === date ? "primary" : "secondary"} aria-pressed={item.date === date} onClick={() => setChosen(item.date)}>
                  {formatShortDate(item.date)}{classes.some((roll) => roll.date === item.date) ? " ✓" : ""}
                </Button>
              ))}
            </div>
          )}
          <h3 className="font-semibold">{[formatDate(date), formatHours(day)].filter(Boolean).join(", ")}</h3>
          {date > today() ? (
            <p className="ui-muted">A chamada abre no dia da aula.</p>
          ) : (
            <form className="grid gap-5" onSubmit={save}>
              <fieldset className="grid gap-1" disabled={busy}>
                <legend className="mb-2">{count} de {people.length} presentes{saved ? "" : " (chamada ainda não salva)"}</legend>
                {people.map((person) => (
                  <label key={person.id} className="flex cursor-pointer items-center gap-3 py-2">
                    <input type="checkbox" className="h-6 w-6" checked={present.has(person.id)} onChange={(event) => toggle(person.id, event.target.checked)} />
                    {person.name}
                  </label>
                ))}
              </fieldset>
              <div className="ui-actions">
                <Button type="submit" disabled={busy}>Salvar chamada</Button>
                <Button variant="secondary" disabled={busy} onClick={() => mark(people.map((person) => person.id))}>Marcar todos</Button>
                {saved && <Button variant="secondary" disabled={busy} onClick={remove}>Apagar esta chamada</Button>}
              </div>
            </form>
          )}
          {classes.length > 0 && <Attendance people={people} days={days} classes={classes} />}
        </>
      )}
      {classes.length > 0 && (
        <div className="ui-actions">
          <Button
            variant="secondary"
            disabled={busy || complete === 0 || missing > 0}
            onClick={() => run(`cursos/${course.id}/finalizar`, { method: "POST" }, () => (complete === 1 ? "1 aluno finalizado." : `${complete} alunos finalizados.`))}
          >
            Finalizar quem teve 100% de presença
          </Button>
          <p className="ui-muted">
            {missing > 0 ? `Libera quando todos os dias tiverem chamada. ${missing === 1 ? "Falta 1 dia." : `Faltam ${missing} dias.`}` : "Para os demais, mude a situação na lista de alunos."}
          </p>
        </div>
      )}
    </Panel>
  );
}
