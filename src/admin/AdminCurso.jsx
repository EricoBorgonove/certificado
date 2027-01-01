import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Dialog, Field, Notice, PageTemplate, Panel, Select, Table, TableContainer, Textarea, Toast } from "@borgonove/ui";
import CloneCourse from "./CloneCourse";
import CourseForm from "./CourseForm";
import DeleteCourse from "./DeleteCourse";
import RollCall from "./RollCall";
import ScheduleNotice from "./ScheduleNotice";
import SelfPacedForm from "./SelfPacedForm";
import SignupQrCode from "./SignupQrCode";
import SignupSettings from "./SignupSettings";
import { signatureFromPhoto } from "./signature";
import { STATUS_OPTIONS } from "./status";
import { formatDate, formatPeriod, useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

// What the server answers about the enrollment notice.
const STATUS_NOTICES = {
  sent: " O aluno foi avisado por e-mail.",
  failed: " O e-mail de aviso ao aluno não saiu.",
};

function Course({ id }) {
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [details, setDetails] = useState(null);
  // The course that was cloned sends the message.
  const [notice, setNotice] = useState(state?.notice ? { text: state.notice } : null);
  const [names, setNames] = useState("");
  const [busy, setBusy] = useState(false);
  const [chosenStatus, setNewStatus] = useState("pending");
  const [inviting, setInviting] = useState(true);
  const [students, setStudents] = useState([]);
  const [chosen, setChosen] = useState("");
  const [revoking, setRevoking] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);
  // The class days the students know, while they were not told about the new ones.
  const [knownDays, setKnownDays] = useState(null);
  const [testEmail, setTestEmail] = useState("");
  const namesId = useId();
  const chosenId = useId();
  const statusId = useId();
  const fileId = useId();
  useTitle(details?.course.name ?? "Curso");

  useEffect(() => {
    let active = true;
    api(`cursos/${id}`).then((result) => {
      if (!active) return;
      if (result.ok) setDetails(result.data);
      else setNotice({ tone: "error", text: result.message });
    });
    // Registered students, to enroll without typing them again.
    api("alunos").then((result) => {
      if (active && result.ok) setStudents(result.data.students);
    });
    return () => {
      active = false;
    };
  }, [api, id]);

  // Shown once: reloading the page does not repeat it.
  useEffect(() => {
    if (state?.notice) navigate(".", { replace: true, state: null });
  }, [state, navigate]);

  /** Every change answers with the updated course, shown right away. */
  async function run(path, options, done) {
    setBusy(true);
    const result = await api(path, options);
    setBusy(false);
    if (result.ok) setDetails(result.data);
    const text = result.ok ? done?.(result.data) : result.message;
    setNotice(text ? { tone: result.ok && result.data.notice !== "failed" ? "info" : "error", text } : null);
    return result;
  }

  if (!details) {
    return (
      <PageTemplate>
        {notice?.tone === "error" ? <Notice tone="error">{notice.text}</Notice> : <p role="status">Carregando o curso…</p>}
      </PageTemplate>
    );
  }

  const { course, participants, days, classes, content, publicUrl, emailEnabled } = details;
  const selfPaced = Boolean(course.self_paced);
  // Nobody waits for a payment or finishes a self-paced course.
  const newStatus = selfPaced ? "enrolled" : chosenStatus;
  const statusesOf = (person) => (selfPaced ? STATUS_OPTIONS.filter(([status]) => status === "enrolled" || status === "canceled" || status === person.status) : STATUS_OPTIONS);
  const waiting = participants.filter((person) => person.status === "finished" && !person.code).length;
  const issued = participants.filter((person) => person.code).length;
  const toEmail = participants.filter((person) => person.code && !person.revoked_at && person.email && !person.emailed_at);
  const linkOf = (person) => `${publicUrl}/c/${person.code}`;

  const notEnrolled = students.filter((student) => !participants.some((person) => person.student_id === student.id));
  const presences = (person) => classes.filter((day) => day.present.includes(person.id)).length;

  const receipts = participants.filter((person) => person.receipt_at && person.status === "pending").length;

  const changeStatus = (person, status) =>
    run(`matriculas/${person.id}`, { method: "PATCH", body: { status } }, ({ notice: sent }) => `Situação de ${person.name} salva.${STATUS_NOTICES[sent] ?? ""}`);

  /** The form shows its own result, so the message of run() would repeat it. */
  async function saveCourse(form) {
    const result = await run(`cursos/${course.id}`, { method: "PUT", body: form });
    setNotice(null);
    // Changed twice before telling anyone: the students only know the first days.
    if (result.ok && !selfPaced) setKnownDays((current) => current ?? days);
    return result;
  }

  async function enroll(event) {
    event.preventDefault();
    const result = await run(`cursos/${course.id}/matriculas`, { method: "POST", body: { studentId: Number(chosen), status: newStatus } }, () => "Aluno incluído no curso.");
    if (result.ok) setChosen("");
  }

  async function addNames(event) {
    event.preventDefault();
    const known = new Set(participants.map((person) => person.id));
    const result = await run(`cursos/${course.id}/alunos`, { method: "POST", body: { names: names.split("\n"), status: newStatus } });
    if (!result.ok) return;
    setNames("");
    const added = result.data.participants.filter((person) => !known.has(person.id));
    const summary = added.length === 1 ? "1 aluno incluído." : `${added.length} alunos incluídos.`;
    const toInvite = inviting && emailEnabled ? added.filter((person) => person.email && !person.has_password) : [];
    setBusy(true);
    let sent = 0;
    for (const person of toInvite) {
      setNotice({ text: `${summary} Enviando convite ${sent + 1} de ${toInvite.length}…`, pending: true });
      const invited = await api(`alunos/${person.student_id}/convite`, { method: "POST" });
      if (!invited.ok) {
        setNotice({ tone: "error", text: `${summary} ${sent} de ${toInvite.length} convites enviados. Parou em ${person.name}: ${invited.message} Reenvie pelo cadastro de alunos.` });
        setBusy(false);
        return;
      }
      sent += 1;
    }
    setBusy(false);
    setNotice({ text: sent > 0 ? `${summary} ${sent === 1 ? "1 convite enviado" : `${sent} convites enviados`} por e-mail.` : summary });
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
      setNotice({ text: `Enviando ${sent + 1} de ${toEmail.length}…`, pending: true });
      const result = await api(`matriculas/${person.id}/enviar`, { method: "POST" });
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
      description={selfPaced ? "Curso livre: sem data, chamada e certificado." : `${formatPeriod(course.event_date, course.end_date)}, ${course.place}. ${course.hours} horas.`}
      actions={
        <>
          <CloneCourse course={course} days={days} />
          <SignupQrCode course={course} publicUrl={publicUrl} closed={!course.signup_open || details.started} />
          {!selfPaced && (
            <a className="ui-button ui-button--secondary" href={`/api/admin/certificados/cursos/${course.id}/previa.pdf`} target="_blank" rel="noreferrer">
              Ver prévia do certificado
            </a>
          )}
        </>
      }
    >
      <Toast notice={notice} onClose={() => setNotice(null)} />

      <SignupSettings key={`signup-${course.id}`} course={course} days={days} started={details.started} publicUrl={publicUrl} busy={busy} run={run} setNotice={setNotice} />

      <Panel title="Alunos do curso">
        {receipts > 0 && <Notice>{receipts === 1 ? "1 comprovante aguarda a sua conferência." : `${receipts} comprovantes aguardam a sua conferência.`} Confira o pagamento na sua conta antes de dar baixa.</Notice>}
        {!selfPaced && <div className="ui-field max-w-xs">
          <label htmlFor={statusId}>Incluir como</label>
          <Select id={statusId} value={newStatus} onChange={(event) => setNewStatus(event.target.value)}>
            {STATUS_OPTIONS.filter(([status]) => status === "pending" || status === "enrolled").map(([status, label]) => <option key={status} value={status}>{label}</option>)}
          </Select>
        </div>}
        {notEnrolled.length > 0 && (
          <form className="grid gap-4" onSubmit={enroll}>
            <div className="ui-field">
              <label htmlFor={chosenId}>Aluno já cadastrado</label>
              <Select id={chosenId} value={chosen} onChange={(event) => setChosen(event.target.value)}>
                <option value="">Escolha um aluno</option>
                {notEnrolled.map((student) => <option key={student.id} value={student.id}>{student.name}{student.email ? ` (${student.email})` : ""}</option>)}
              </Select>
            </div>
            <Button type="submit" variant="secondary" className="w-fit" disabled={busy || !chosen}>Incluir no curso</Button>
          </form>
        )}
        <form className="grid gap-4" onSubmit={addNames}>
          <div className="ui-field">
            <label htmlFor={namesId}>Alunos novos</label>
            <Textarea id={namesId} rows={4} value={names} onChange={(event) => setNames(event.target.value)} aria-describedby={`${namesId}-help`} />
            <p id={`${namesId}-help`} className="ui-muted">Um aluno por linha: o nome completo{selfPaced ? "" : ", como deve sair no certificado,"} e o e-mail. Exemplo: Ana Souza; ana@exemplo.com. O e-mail é o login do aluno.</p>
            {emailEnabled && (
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" className="h-5 w-5" checked={inviting} onChange={(event) => setInviting(event.target.checked)} />
                Enviar por e-mail o convite para criar a senha e completar os dados
              </label>
            )}
          </div>
          <Button type="submit" variant="secondary" className="w-fit" disabled={busy || !names.trim()}>Cadastrar e incluir</Button>
        </form>

        {participants.length > 0 && (
          <TableContainer>
            <Table className="text-left text-sm">
              <thead>
                <tr>
                  <th className="p-3">Nome</th>
                  <th className="p-3">Situação</th>
                  {!selfPaced && <th className="p-3">Presença</th>}
                  {content.visible > 0 && <th className="p-3">Conteúdo</th>}
                  {!selfPaced && <th className="p-3">Certificado</th>}
                  <th className="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((person) => (
                  <tr key={person.id} className="border-t border-slate-700">
                    <td className="p-3">
                      <span className="font-semibold">{person.name}</span>
                      <span className="ui-muted block">{person.email || "Sem e-mail"}</span>
                    </td>
                    <td className="p-3">
                      <Select
                        aria-label={`Situação de ${person.name}`}
                        className="min-w-[11rem]"
                        value={person.status}
                        disabled={busy || Boolean(person.code)}
                        onChange={(event) => changeStatus(person, event.target.value)}
                      >
                        {statusesOf(person).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                      </Select>
                      {person.receipt_at && (
                        <div className="mt-2 grid gap-2">
                          <a className="underline" href={`/api/admin/certificados/matriculas/${person.id}/comprovante`} target="_blank" rel="noreferrer">Ver comprovante de {formatDate(person.receipt_at.slice(0, 10))}</a>
                          {person.status === "pending" && <Button className="w-fit" disabled={busy} aria-label={`Dar baixa no pagamento de ${person.name}`} onClick={() => changeStatus(person, "enrolled")}>Dar baixa</Button>}
                        </div>
                      )}
                    </td>
                    {!selfPaced && <td className="p-3 whitespace-nowrap">{classes.length > 0 ? `${presences(person)} de ${classes.length}` : <span className="ui-muted">Sem chamada</span>}</td>}
                    {content.visible > 0 && <td className="p-3 whitespace-nowrap">{person.items_done} de {content.visible}</td>}
                    {!selfPaced && <td className="p-3 whitespace-nowrap">
                      {!person.code && <span className="ui-muted">Não emitido</span>}
                      {person.code && (person.revoked_at ? "Cancelado" : <a className="underline" href={`/c/${person.code}`} target="_blank" rel="noreferrer">{person.code}</a>)}
                      {person.emailed_at && <span className="ui-muted block">Enviado em {formatDate(person.emailed_at.slice(0, 10))}</span>}
                    </td>}
                    <td className="p-3">
                      <div className="flex gap-4 whitespace-nowrap">
                        {!person.code && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`matriculas/${person.id}`, { method: "DELETE" }, () => `${person.name} saiu do curso.`)}>Remover do curso</button>}
                        {emailEnabled && person.code && !person.revoked_at && person.email && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`matriculas/${person.id}/enviar`, { method: "POST" }, () => `Certificado enviado para ${person.email}.`)}>{person.emailed_at ? "Reenviar e-mail" : "Enviar e-mail"}</button>}
                        {person.code && !person.revoked_at && <button type="button" className="py-2 underline" onClick={() => copyMessage(person)}>Copiar mensagem</button>}
                        {person.code && !person.revoked_at && <button type="button" className="py-2 underline" onClick={() => setRevoking(person)}>Cancelar certificado</button>}
                        {person.revoked_at && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`matriculas/${person.id}/revogar`, { method: "POST", body: { revoked: false } }, () => "O certificado voltou a valer.")}>Reativar certificado</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableContainer>
        )}
        <p className="ui-muted">Para corrigir o nome ou o e-mail, abra o <Link className="underline" to="/admin/alunos">cadastro de alunos</Link>.</p>
      </Panel>

      {!selfPaced && <RollCall course={course} participants={participants} days={days} classes={classes} busy={busy} run={run} />}

      <Panel title="Conteúdo do curso">
        <p className="ui-muted">
          {content.sections === 0
            ? "Monte o curso em seções, com vídeos, textos, arquivos e links na ordem que você quiser."
            : `${content.sections} ${content.sections === 1 ? "seção" : "seções"} com ${content.items} ${content.items === 1 ? "item" : "itens"}, entre vídeos, textos, arquivos e links.`}
        </p>
        <Button to={`/admin/cursos/${course.id}/conteudo`} className="w-fit">{content.items === 0 ? "Montar conteúdo" : "Editar conteúdo"}</Button>
      </Panel>

      {!selfPaced && <>
        <Panel title="Certificados">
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
            <p className="ui-muted">{waiting > 0 ? "Emite para quem está finalizado e ainda não tem certificado." : "Quando a situação do aluno é Finalizado, o certificado pode ser emitido."}</p>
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
      </>}

      <Panel title="Dados do curso">
        {!selfPaced && <p className="ui-muted">Uma correção aqui vale também para os certificados já emitidos.</p>}
        {selfPaced
          ? <SelfPacedForm key={course.id} course={course} submitLabel="Salvar dados" onSave={saveCourse} />
          : <CourseForm key={course.id} course={course} days={days} submitLabel="Salvar dados" onSave={saveCourse} />}
        {knownDays && !details.over && emailEnabled && <ScheduleNotice key={JSON.stringify(days)} participants={participants} before={knownDays} days={days} onDone={(text) => {
          setKnownDays(null);
          setNotice({ text });
        }} />}
      </Panel>

      <DeleteCourse course={course} participants={participants} classes={classes} content={content} />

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
              await run(`matriculas/${revoking.id}/revogar`, { method: "POST" }, () => "Certificado cancelado.");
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

/** The key starts the page again when a cloned course opens from the original. */
export default function AdminCurso() {
  const { id } = useParams();
  return <Course key={id} id={id} />;
}
