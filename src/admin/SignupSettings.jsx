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
export default function SignupSettings({ course, days, started, publicUrl, busy, run, setNotice }) {
  const selfPaced = Boolean(course.self_paced);
  const [form, setForm] = useState(() => ({
    signup_open: Boolean(course.signup_open),
    ...Object.fromEntries(FIELDS.map(({ key }) => [key, course[key]])),
  }));
  const path = `/inscricao/${course.id}`;
  const hidden = Boolean(course.hidden);
  const filled = Boolean((course.schedule || hasTimes(days)) && course.address && course.price);

  let homeStatus = "O curso aparece na página inicial do site até a data dele.";
  if (started) homeStatus = "O primeiro dia do curso já passou: ele não aparece na página inicial do site e a inscrição está fechada. Para voltar, mude os dias em Dados do curso.";
  else if (hidden) homeStatus = "Oculto: o curso não aparece na página inicial do site. O link da inscrição continua valendo.";
  else if (!filled) homeStatus = "Para aparecer na página inicial do site, preencha os horários dos dias, o local e o preço e salve.";

  const toggleHome = () =>
    run(`cursos/${course.id}/visibilidade`, { method: "PUT", body: { hidden: !hidden } }, () => {
      if (!hidden) return "Curso oculto da página inicial do site.";
      return started ? "O curso não está mais oculto, mas o primeiro dia dele já passou." : "O curso voltou para a página inicial do site.";
    });

  async function save(event) {
    event.preventDefault();
    await run(`cursos/${course.id}/inscricao`, { method: "PUT", body: form }, (data) => {
      if (!data.course.signup_open) return selfPaced ? "Inscrições fechadas. Quem já está no curso continua com acesso." : "Dados salvos. As inscrições estão fechadas.";
      return started ? "Dados salvos. A inscrição continua fechada, porque o primeiro dia do curso já passou." : "Inscrições abertas. O link já pode ser divulgado.";
    });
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
      <p className="ui-muted">
        {selfPaced
          ? "Quem se inscreve confirma o e-mail e entra na hora, já com acesso ao texto e aos materiais. O cadastro fica aprovado sozinho."
          : "Quem se inscreve confirma o e-mail e entra no curso como pré-matriculado. Quando ele pagar, mude a situação para Matriculado; isso também aprova o cadastro e avisa o aluno por e-mail. A página usa ainda o nome, a data, o conteúdo e quem assina, dos dados do curso, e fecha sozinha depois da data."}
      </p>
      <form className="grid gap-5" onSubmit={save}>
        {!selfPaced && <div className="grid items-start gap-5 sm:grid-cols-2">
          {FIELDS.map(({ key, ...props }) => (
            <Field key={key} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} {...props} />
          ))}
        </div>}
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
      {!selfPaced && <div className="ui-actions border-t border-slate-700 pt-5">
        <Button variant="secondary" disabled={busy} onClick={toggleHome}>{hidden ? "Mostrar na página inicial" : "Ocultar da página inicial"}</Button>
        <p className="ui-muted">
          {homeStatus}
        </p>
      </div>}
    </Panel>
  );
}
