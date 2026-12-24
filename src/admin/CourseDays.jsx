import { Button, Field } from "@borgonove/ui";

function nextDay(isoDate) {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** The class days of the course, each with its own times. */
export default function CourseDays({ days, onChange }) {
  const update = (index, key) => (event) => onChange(days.map((day, i) => (i === index ? { ...day, [key]: event.target.value } : day)));

  function add() {
    // The day after, at the same times: only the exceptions need typing.
    const last = days.at(-1);
    onChange([...days, { ...last, date: nextDay(last.date) }]);
  }

  return (
    <fieldset className="grid gap-4">
      <legend className="mb-2 font-semibold">Dias e horários das aulas</legend>
      {days.map((day, index) => (
        <div key={index} role="group" aria-label={`Dia ${index + 1}`} className="grid grid-cols-2 items-end gap-4 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <div className="col-span-2 sm:col-span-1">
            <Field label={`Dia ${index + 1}`} type="date" value={day.date} required onChange={update(index, "date")} />
          </div>
          <Field label="Início" type="time" value={day.start} required onChange={update(index, "start")} />
          <Field label="Fim" type="time" value={day.end} required onChange={update(index, "end")} />
          {days.length > 1 && (
            <button type="button" className="justify-self-start py-3 underline" aria-label={`Remover o dia ${index + 1}`} onClick={() => onChange(days.filter((_, i) => i !== index))}>
              Remover
            </button>
          )}
        </div>
      ))}
      <Button variant="secondary" className="w-fit" onClick={add}>Adicionar dia</Button>
      <p className="ui-muted">A chamada e a frequência seguem estes dias. O certificado sai com o período, do primeiro ao último.</p>
    </fieldset>
  );
}
