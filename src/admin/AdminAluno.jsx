import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import ProfileForm from "../ProfileForm";
import { useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

/** One student's record: /admin/alunos/novo or /admin/alunos/:id. */
export default function AdminAluno() {
  const { id } = useParams();
  const isNew = id === "novo";
  const api = useCertificatesApi();
  const navigate = useNavigate();
  // The list, with the page and the filters it was on.
  const listPage = useLocation().state?.from ?? "/admin/alunos";
  const [student, setStudent] = useState(null);
  const [error, setError] = useState("");
  const [invite, setInvite] = useState(true);
  // Null until changed here: saving other data keeps the student's own choice.
  const [news, setNews] = useState(null);
  const [notice, setNotice] = useState(null);
  const [sending, setSending] = useState(false);
  const title = isNew ? "Novo aluno" : (student?.name ?? "Aluno");
  useTitle(title);

  useEffect(() => {
    if (isNew) return undefined;
    let active = true;
    api(`alunos/${id}`).then((result) => {
      if (!active) return;
      if (result.ok) setStudent(result.data.student);
      else setError(result.message);
    });
    return () => {
      active = false;
    };
  }, [api, id, isNew]);

  async function save(values) {
    const result = await api(isNew ? "alunos" : `alunos/${id}`, { method: isNew ? "POST" : "PUT", body: { ...values, ...(news !== null && { news }) } });
    if (!result.ok) return { ok: false, error: result.data.error, field: result.data.field };
    let notice = { text: `Cadastro de ${values.name.trim()} salvo.` };
    if (isNew && invite && values.email.trim()) {
      const sent = await api(`alunos/${result.data.id}/convite`, { method: "POST" });
      notice = sent.ok ? { text: `${notice.text} Convite enviado.` } : { tone: "error", text: `${notice.text} O convite não saiu: ${sent.message}` };
    }
    if (result.data.emailChanged) {
      notice = result.data.codeSent
        ? { text: `${notice.text} Enviamos um código para ${values.email.trim()}: o aluno confirma o novo e-mail e cria a senha de novo.` }
        : { tone: "error", text: `${notice.text} O código para confirmar o novo e-mail não saiu. Use "Enviar convite".` };
    }
    navigate(listPage, { state: { notice } });
    return { ok: true };
  }

  async function sendPassword() {
    setSending(true);
    const result = await api(`alunos/${id}/senha`, { method: "POST" });
    setSending(false);
    setNotice(result.ok ? { text: `E-mail enviado para ${student.email}.` } : { tone: "error", text: result.message });
  }

  async function turnOffTwoFactor() {
    const result = await api(`alunos/${id}/duas-etapas`, { method: "DELETE" });
    if (result.ok) setStudent((current) => ({ ...current, two_factor: false }));
    setNotice(result.ok ? { text: "Duas etapas desativadas. O aluno entra só com a senha." } : { tone: "error", text: result.message });
  }

  return (
    <PageTemplate breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: "Alunos", to: listPage }, { label: title }]} title={title} description="Só o nome é obrigatório aqui. O aluno completa o que faltar no primeiro acesso.">
      <Toast notice={notice} onClose={() => setNotice(null)} />
      {error && <Notice tone="error">{error}</Notice>}
      {!isNew && !student && !error && <p role="status">Carregando o cadastro…</p>}
      {(isNew || student) && (
        <Panel>
          {isNew && (
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-5 w-5" checked={invite} onChange={(event) => setInvite(event.target.checked)} />
              Enviar o convite por e-mail ao salvar
            </label>
          )}
          {!isNew && (
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="h-5 w-5" checked={news ?? student.news} onChange={(event) => setNews(event.target.checked)} />
              Autorizou receber novidades e ofertas de cursos por e-mail
            </label>
          )}
          <ProfileForm
            student={student ?? undefined}
            forAdmin
            emailHint={student?.has_password ? "Se mudar o e-mail, o aluno recebe um código no novo endereço para confirmar e criar a senha de novo." : "É o login do aluno. Sem e-mail, ele não acessa a área."}
            submitLabel="Salvar cadastro"
            onSave={save}
          />
        </Panel>
      )}
      {student?.email && (
        <Panel title="Senha de acesso">
          <p>
            {student.has_password
              ? `O botão envia para ${student.email} um código, que vale por 24 horas, para o aluno cadastrar uma nova senha. A atual continua valendo até ele trocar.`
              : `Este aluno ainda não criou a senha. O botão envia para ${student.email} o convite com um código, que vale por 7 dias.`}
          </p>
          <Button variant="secondary" className="w-fit" disabled={sending} onClick={sendPassword}>{student.has_password ? "Resetar senha" : "Enviar convite"}</Button>
        </Panel>
      )}
      {student?.two_factor && (
        <Panel title="Verificação em duas etapas">
          <p>Este aluno entra com a senha e um código do celular. Desative só se ele perdeu o celular e os códigos de recuperação, e depois de confirmar que é ele mesmo.</p>
          <Button variant="secondary" className="w-fit" onClick={turnOffTwoFactor}>Desativar duas etapas</Button>
        </Panel>
      )}
    </PageTemplate>
  );
}
