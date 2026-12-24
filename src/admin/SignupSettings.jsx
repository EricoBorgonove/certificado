import { useState } from "react";
import { Button, Field, Panel } from "@borgonove/ui";
import { hasTimes } from "../../shared/schedule";

const FIELDS = [
  { key: "schedule", label: "Sobre o horário (opcional)", hint: "Os dias e horários vêm dos dados do curso. Por exemplo: almoço incluso, das 12h às 13h", maxLength: 160 },
  { key: "address", label: "Local com endereço", maxLength: 200 },
  { key: "price", label: "Preço", hint: "Por exemplo: R$ 250 em até 3x sem juros", maxLength: 120 },
  { key: "signup_note", label: "O que levar (opcional)", maxLength: 300 },
];

/** Opens and closes the public sign-up page of the course. */
export default function SignupSettings({ course, days, publicUrl, busy, run, setNotice }) {
  const [form, setForm] = useState(() => ({
    signup_open: Boolean(course.signup_open),
    ...Object.fromEntries(FIELDS.map(({ key }) => [key, course[key]])),
  }));
  const path = `/inscricao/${course.id}`;
  const hidden = Boolean(course.hidden);
  const filled = Boolean((course.schedule || hasTimes(days)) && course.address && course.price);

  const toggleHome = () =>
    run(`cursos/${course.id}/visibilidade`, { method: "PUT", body: { hidden: !hidden } }, () =>
      hidden ? "O curso voltou para a página inicial do site." : "Curso oculto da página inicial do site.",
    );

  async function save(event) {
    event.preventDefault();
    await run(`cursos/${course.id}/inscricao`, { method: "PUT", body: form }, (data) =>
      data.course.signup_open ? "Inscrições abertas. O link já pode ser divulgado." : "Dados salvos. As inscrições estão fechadas.",
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${publicUrl}${path}`);
      setNotice({ text: "Link da inscrição copiado." });
    } catch {
      setNotice({ tone: "error", text: "O navegador não deixou copiar. Abra a página e copie o endereço." });
    }
  }

  return (
    <Panel title="Página de inscrição">
      <p className="ui-muted">Quem se inscreve confirma o e-mail e entra no curso como pré-matriculado. Quando ele pagar, mude a situação para Matriculado; isso também aprova o cadastro. A página usa ainda o nome, a data, o conteúdo e quem assina, dos dados do curso, e fecha sozinha depois da data.</p>
      <form className="grid gap-5" onSubmit={save}>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          {FIELDS.map(({ key, ...props }) => (
            <Field key={key} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} {...props} />
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={form.signup_open} onChange={(event) => setForm((current) => ({ ...current, signup_open: event.target.checked }))} />
          Inscrições abertas
        </label>
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>Salvar inscrição</Button>
          {Boolean(course.signup_open) && (
            <>
              <Button variant="secondary" onClick={copyLink}>Copiar link</Button>
              <a className="ui-button ui-button--secondary" href={path} target="_blank" rel="noreferrer">Abrir página</a>
            </>
          )}
        </div>
      </form>
      <div className="ui-actions border-t border-slate-700 pt-5">
        <Button variant="secondary" disabled={busy} onClick={toggleHome}>{hidden ? "Mostrar na página inicial" : "Ocultar da página inicial"}</Button>
        <p className="ui-muted">
          {hidden && "Oculto: o curso não aparece na página inicial do site. O link da inscrição continua valendo."}
          {!hidden && (filled ? "O curso aparece na página inicial do site até a data dele." : "Para aparecer na página inicial do site, preencha os horários dos dias, o local e o preço e salve.")}
        </p>
      </div>
    </Panel>
  );
}
