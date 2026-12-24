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
  const [editing, setEditing] = useState(null);
  const [revoking, setRevoking] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);
  const [testEmail, setTestEmail] = useState("");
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

  const { course, participants, publicUrl, emailEnabled } = details;
  const waiting = participants.filter((person) => person.attended && !person.code).length;
  const issued = participants.filter((person) => person.code).length;
  const toEmail = participants.filter((person) => person.code && !person.revoked_at && person.email && !person.emailed_at);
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

  /** One request per student: a failure stops there and keeps who already received. */
  async function sendToAll() {
    setSendingAll(false);
    setBusy(true);
    let sent = 0;
    for (const person of toEmail) {
      setNotice({ text: `Enviando ${sent + 1} de ${toEmail.length}…` });
      const result = await api(`alunos/${person.id}/enviar`, { method: "POST" });
      if (!result.ok) {
        setNotice({ tone: "error", text: `${sent} de ${toEmail.length} enviados. Parou em ${person.name}: ${result.message}` });
        setBusy(false);
        return;
      }
      setDetails(result.data);
      sent += 1;
    }
    setBusy(false);
    setNotice({ text: sent === 1 ? "1 certificado enviado por e-mail." : `${sent} certificados enviados por e-mail.` });
  }

  async function sendTest(event) {
    event.preventDefault();
    await run(`cursos/${course.id}/email-teste`, { method: "POST", body: { email: testEmail } }, () => `Teste enviado para ${testEmail}.`);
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
            <p id={`${namesId}-help`} className="ui-muted">Um aluno por linha: o nome completo, como deve sair no certificado, e o e-mail. Exemplo: Ana Souza; ana@exemplo.com. O e-mail é opcional.</p>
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
                    <td className="p-3">
                      <span className="font-semibold">{person.name}</span>
                      <span className="ui-muted block">{person.email || "Sem e-mail"}</span>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {!person.code && <span className="ui-muted">Não emitido</span>}
                      {person.code && (person.revoked_at ? <Badge>Cancelado</Badge> : <a className="underline" href={`/c/${person.code}`} target="_blank" rel="noreferrer">{person.code}</a>)}
                      {person.emailed_at && <span className="ui-muted block">Enviado em {formatDate(person.emailed_at.slice(0, 10))}</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-4 whitespace-nowrap">
                        <button type="button" className="py-2 underline" onClick={() => setEditing({ ...person, email: person.email ?? "" })}>Editar</button>
                        {!person.code && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${person.id}`, { method: "DELETE" }, () => `${person.name} saiu da lista.`)}>Remover</button>}
                        {emailEnabled && person.code && !person.revoked_at && person.email && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${person.id}/enviar`, { method: "POST" }, () => `Certificado enviado para ${person.email}.`)}>{person.emailed_at ? "Reenviar e-mail" : "Enviar e-mail"}</button>}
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

      <Panel title="Envio por e-mail">
        {emailEnabled ? (
          <>
            <p className="ui-muted">Cada aluno recebe o link do certificado e o PDF anexado. Antes, envie um teste para o seu e-mail.</p>
            <form className="grid max-w-md gap-4" onSubmit={sendTest}>
              <Field label="E-mail para o teste" type="email" value={testEmail} maxLength={254} required onChange={(event) => setTestEmail(event.target.value)} />
              <Button type="submit" variant="secondary" className="w-fit" disabled={busy}>Enviar teste</Button>
            </form>
            <div className="ui-actions">
              <Button disabled={busy || toEmail.length === 0} onClick={() => setSendingAll(true)}>
                {toEmail.length > 0 ? `Enviar ${toEmail.length} por e-mail` : "Enviar por e-mail"}
              </Button>
              <p className="ui-muted">{toEmail.length > 0 ? "Envia para quem tem certificado e ainda não recebeu." : "Ninguém com certificado e e-mail aguarda envio."}</p>
            </div>
          </>
        ) : (
          <p className="ui-muted">O envio está desligado: faltam SMTP_USER e SMTP_PASS no Dokploy.</p>
        )}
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

      {editing && (
        <Dialog open title="Editar aluno" onClose={() => setEditing(null)}>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const { ok } = await run(`alunos/${editing.id}`, { method: "PATCH", body: { name: editing.name, email: editing.email } }, () => "Dados do aluno salvos.");
              if (ok) setEditing(null);
            }}
          >
            <Field label="Nome completo" value={editing.name} maxLength={120} required onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
            <Field label="E-mail (opcional)" type="email" value={editing.email} maxLength={254} onChange={(event) => setEditing({ ...editing, email: event.target.value })} />
            <Button type="submit" className="w-fit" disabled={busy}>Salvar</Button>
          </form>
        </Dialog>
      )}
      {sendingAll && (
        <Dialog open title={toEmail.length === 1 ? "Enviar 1 certificado por e-mail?" : `Enviar ${toEmail.length} certificados por e-mail?`} onClose={() => setSendingAll(false)}>
          <p className="ui-muted mb-4">Os alunos recebem na hora, e o envio não pode ser desfeito.</p>
          <Button onClick={sendToAll}>Enviar agora</Button>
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
