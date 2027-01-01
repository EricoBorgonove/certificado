import { useState } from "react";
import { Button, Dialog, Notice } from "@borgonove/ui";
import { formatHours, scheduleChange } from "../../shared/schedule";
import { formatDate } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

const MARKS = { date: "nova data", time: "novo horário" };

function Days({ title, days }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul>
        {days.map((day) => (
          <li key={day.date}>
            {[formatDate(day.date), formatHours(day)].filter(Boolean).join(", ")}
            {day.changed && days.length > 1 && <strong> ({MARKS[day.changed]})</strong>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** After the class days changed: asks whether to tell the students. Nothing is sent without the click. */
export default function ScheduleNotice({ participants, before, days, onDone }) {
  const api = useCertificatesApi();
  const [open, setOpen] = useState(true);
  const [sent, setSent] = useState([]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const change = scheduleChange(before, days);
  const active = participants.filter((person) => person.status === "pending" || person.status === "enrolled");
  const toTell = active.filter((person) => person.email && !sent.includes(person.id));
  const withoutEmail = active.filter((person) => !person.email);
  if (!change || toTell.length === 0) return null;

  const what = change.kind === "time" ? "o novo horário" : days.length > 1 ? "as novas datas" : "a nova data";

  /** One request per student: a failure stops there, and trying again skips who already received. */
  async function send() {
    setError("");
    for (const [index, person] of toTell.entries()) {
      setProgress(`Enviando ${index + 1} de ${toTell.length}…`);
      const result = await api(`matriculas/${person.id}/nova-data`, { method: "POST", body: { previous: before } });
      if (!result.ok) {
        setProgress("");
        setError(`${index} de ${toTell.length} enviados. Parou em ${person.name}: ${result.message}`);
        return;
      }
      setSent((current) => [...current, person.id]);
    }
    const total = sent.length + toTell.length;
    onDone(total === 1 ? "1 aluno avisado por e-mail." : `${total} alunos avisados por e-mail.`);
  }

  return (
    <>
      <div className="ui-actions">
        <Button variant="secondary" onClick={() => setOpen(true)}>Avisar os alunos por e-mail</Button>
        <p className="ui-muted">Os alunos ainda não foram avisados sobre {what}. Esta opção vale até você sair da página.</p>
      </div>
      {open && (
        <Dialog open title={`Avisar os alunos sobre ${what}?`} onClose={() => !progress && setOpen(false)}>
          <div className="grid gap-5">
            <Days title="Como ficou" days={change.days} />
            {change.old.length > 0 && <Days title="Não vale mais" days={change.old.map((day) => ({ ...day, changed: null }))} />}
            <p className="ui-muted">
              {toTell.length === 1 ? `O e-mail vai para ${toTell[0].name}.` : `O e-mail vai para ${toTell.length} alunos, entre pré-matriculados e matriculados.`} O envio não pode ser desfeito.
              {withoutEmail.length > 0 && ` Sem e-mail no cadastro, não recebem: ${withoutEmail.map((person) => person.name).join(", ")}.`}
            </p>
            {error && <Notice tone="error">{error}</Notice>}
            <div className="ui-actions">
              <Button disabled={Boolean(progress)} onClick={send}>{progress || (toTell.length === 1 ? "Enviar e-mail" : `Enviar para ${toTell.length} alunos`)}</Button>
              <Button variant="secondary" disabled={Boolean(progress)} onClick={() => setOpen(false)}>Agora não</Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
