import { useEffect, useId, useState } from "react";
import { useParams } from "react-router-dom";
import { Badge, Button, Dialog, Field, Notice, PageTemplate, Panel, Table, TableContainer, Textarea } from "@borgonove/ui";
import CourseForm from "./CourseForm";
import { signatureFromPhoto } from "./signature";
import { formatDate, useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

export default function AdminCurso() {
  const { id } = useParams();
  const api = useCertificatesApi();
  const [details, setDetails] = useState(null);
  const [notice, setNotice] = useState(null);
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [revoking, setRevoking] = useState(null);
  const namesId = useId();
  const fileId = useId();
  useTitle(details?.course.name ?? "Curso");

  useEffect(() => {
    let active = true;
    api(`cursos/${id}`).then((result) => {
      if (!active) return;
      if (result.ok) setDetails(result.data);
      else setNotice({ tone: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [api, id]);

  /** Every change answers with the updated course, shown right away. */
  async function run(path, options, done) {
    setBusy(true);
    const result = await api(path, options);
    setBusy(false);
    if (result.ok) setDetails(result.data);
    const text = result.ok ? done?.(result.data) : result.message;
    setNotice(text ? { tone: result.ok ? "info" : "error", text } : null);
    return result;
  }

  if (!details) {
    return (
      <PageTemplate>
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : <p role="status">Carregando o curso…</p>}
      </PageTemplate>
    );
  }

  const { course, participants, publicUrl } = details;
  const waiting = participants.filter((person) => person.attended && !person.code).length;
  const issued = participants.filter((person) => person.code).length;
  const linkOf = (person) => `${publicUrl}/c/${person.code}`;

  function showAttendance(personId, attended) {
    setDetails((current) => ({
      ...current,
      participants: current.participants.map((person) => (person.id === personId ? { ...person, attended } : person)),
    }));
  }

  /** Shown at once, so a whole class can be marked without waiting for each answer. */
  async function markAttendance(person, attended) {
    showAttendance(person.id, attended);
    const result = await api(`alunos/${person.id}`, { method: "PATCH", body: { attended } });
    if (result.ok) return;
    showAttendance(person.id, !attended);
    setNotice({ tone: "error", text: result.message });
  }

  async function addNames(event) {
    event.preventDefault();
    const before = participants.length;
    const result = await run(`cursos/${course.id}/alunos`, { method: "POST", body: { names: names.split("\n") } }, (data) => {
      const added = data.participants.length - before;
      return added === 1 ? "1 aluno adicionado." : `${added} alunos adicionados.`;
    });
    if (result.ok) setNames("");
  }

  async function saveSignature(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const png = await signatureFromPhoto(file).catch(() => null);
    if (!png) {
      setNotice({ tone: "error", text: "Não encontrei a assinatura na foto. Use caneta escura em papel branco." });
      return;
    }
    await run(`cursos/${course.id}/assinatura`, { method: "PUT", body: { png } }, () => "Assinatura salva. Confira na prévia.");
  }

  async function copyMessage(person) {
    const message = `Olá, ${person.name.split(" ")[0]}! Seu certificado de ${course.name} está pronto: ${linkOf(person)}\n\nNa página você baixa o PDF e adiciona o certificado ao LinkedIn.`;
    try {
      await navigator.clipboard.writeText(message);
      setNotice({ text: `Mensagem de ${person.name} copiada. Cole no WhatsApp.` });
    } catch {
      setNotice({ tone: "error", text: "O navegador não deixou copiar. Abra o certificado e copie o link." });
    }
  }

  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: course.name }]}
      title={course.name}
      description={`${formatDate(course.event_date)}, ${course.place}. ${course.hours} horas.`}
      actions={
        <a className="ui-button ui-button--secondary" href={`/api/admin/certificados/cursos/${course.id}/previa.pdf`} target="_blank" rel="noreferrer">
          Ver prévia do certificado
        </a>
      }
    >
      <div className="sticky top-28 z-10 empty:hidden">{notice && <div className="rounded-[10px] bg-slate-950"><Notice tone={notice.tone}>{notice.text}</Notice></div>}</div>

      <Panel title="Alunos">
        <form className="grid gap-4" onSubmit={addNames}>
          <div className="ui-field">
            <label htmlFor={namesId}>Adicionar alunos</label>
            <Textarea id={namesId} rows={4} value={names} onChange={(event) => setNames(event.target.value)} aria-describedby={`${namesId}-help`} />
            <p id={`${namesId}-help`} className="ui-muted">Cole a lista com um nome completo por linha, como deve sair no certificado.</p>
          </div>
          <Button type="submit" variant="secondary" className="w-fit" disabled={busy || !names.trim()}>Adicionar</Button>
        </form>

        {participants.length > 0 && (
          <TableContainer>
            <Table className="text-left text-sm">
              <thead>
                <tr>
                  <th className="p-3">Presente</th>
                  <th className="p-3">Nome</th>
                  <th className="p-3">Certificado</th>
                  <th className="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((person) => (
                  <tr key={person.id} className="border-t border-slate-700">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        className="h-5 w-5"
                        aria-label={`${person.name} esteve presente`}
                        checked={Boolean(person.attended)}
                        disabled={busy || Boolean(person.code)}
                        onChange={(event) => markAttendance(person, event.target.checked)}
                      />
                    </td>
                    <td className="p-3 font-semibold">{person.name}</td>
                    <td className="p-3 whitespace-nowrap">
                      {!person.code && <span className="ui-muted">Não emitido</span>}
                      {person.code && (person.revoked_at ? <Badge>Cancelado</Badge> : <a className="underline" href={`/c/${person.code}`} target="_blank" rel="noreferrer">{person.code}</a>)}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-4 whitespace-nowrap">
                        <button type="button" className="py-2 underline" onClick={() => setRenaming({ ...person })}>Corrigir nome</button>
                        {!person.code && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${person.id}`, { method: "DELETE" }, () => `${person.name} saiu da lista.`)}>Remover</button>}
                        {person.code && !person.revoked_at && <button type="button" className="py-2 underline" onClick={() => copyMessage(person)}>Copiar mensagem</button>}
                        {person.code && !person.revoked_at && <button type="button" className="py-2 underline" onClick={() => setRevoking(person)}>Cancelar</button>}
                        {person.revoked_at && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${person.id}/revogar`, { method: "POST", body: { revoked: false } }, () => "O certificado voltou a valer.")}>Reativar</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableContainer>
        )}

        <div className="ui-actions">
          <Button
            disabled={busy || waiting === 0}
            onClick={() => run(`cursos/${course.id}/emitir`, { method: "POST" }, (data) => {
              const total = data.participants.filter((person) => person.code).length - issued;
              return total === 1 ? "1 certificado emitido." : `${total} certificados emitidos.`;
            })}
          >
            {waiting > 0 ? `Emitir ${waiting} ${waiting === 1 ? "certificado" : "certificados"}` : "Emitir certificados"}
          </Button>
          <p className="ui-muted">{waiting > 0 ? "Emite para quem está presente e ainda não tem certificado." : "Marque quem esteve presente para emitir."}</p>
        </div>
      </Panel>

      <Panel title="Assinatura">
        <p className="ui-muted">
          {course.has_signature
            ? "O certificado sai com a assinatura enviada."
            : "O certificado sai só com a linha e o nome. Envie uma foto da assinatura em papel branco, feita com caneta escura; o fundo é removido."}
        </p>
        <div className="ui-actions">
          <label htmlFor={fileId} className="ui-button ui-button--secondary cursor-pointer focus-within:outline focus-within:outline-2">
            {course.has_signature ? "Trocar assinatura" : "Enviar foto da assinatura"}
            <input id={fileId} type="file" accept="image/*" className="sr-only" onChange={saveSignature} />
          </label>
          {course.has_signature && <Button variant="secondary" disabled={busy} onClick={() => run(`cursos/${course.id}/assinatura`, { method: "PUT", body: { png: null } }, () => "Assinatura removida.")}>Remover</Button>}
        </div>
      </Panel>

      <Panel title="Dados do curso">
        <p className="ui-muted">Uma correção aqui vale também para os certificados já emitidos.</p>
        <CourseForm key={course.id} course={course} submitLabel="Salvar dados" onSave={(form) => run(`cursos/${course.id}`, { method: "PUT", body: form })} />
      </Panel>

      {renaming && (
        <Dialog open title="Corrigir nome" onClose={() => setRenaming(null)}>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const { ok } = await run(`alunos/${renaming.id}`, { method: "PATCH", body: { name: renaming.name } }, () => "Nome corrigido.");
              if (ok) setRenaming(null);
            }}
          >
            <Field label="Nome completo" value={renaming.name} maxLength={120} required onChange={(event) => setRenaming({ ...renaming, name: event.target.value })} />
            <Button type="submit" className="w-fit" disabled={busy}>Salvar nome</Button>
          </form>
        </Dialog>
      )}
      {revoking && (
        <Dialog open title={`Cancelar o certificado de ${revoking.name}?`} onClose={() => setRevoking(null)}>
          <p className="ui-muted mb-4">A página de validação passa a dizer que ele não vale mais. Você pode reativar depois.</p>
          <Button
            disabled={busy}
            onClick={async () => {
              await run(`alunos/${revoking.id}/revogar`, { method: "POST" }, () => "Certificado cancelado.");
              setRevoking(null);
            }}
          >
            Cancelar certificado
          </Button>
        </Dialog>
      )}
    </PageTemplate>
  );
}
