import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Badge, Button, Dialog, EmptyState, Field, Notice, PageTemplate, Panel, Table, TableContainer, Toast } from "@borgonove/ui";
import { useTitle } from "../text";
import { STATUS } from "./status";
import { useCertificatesApi } from "./useCertificatesApi";

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default function AdminAlunos() {
  const api = useCertificatesApi();
  const [data, setData] = useState(null);
  const { state } = useLocation();
  const [notice, setNotice] = useState(state?.notice ?? null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  useTitle("Alunos");

  useEffect(() => {
    let active = true;
    api("alunos").then((result) => {
      if (!active) return;
      if (result.ok) setData(result.data);
      else setLoadError(result.message);
    });
    return () => {
      active = false;
    };
  }, [api]);

  async function run(path, options, done) {
    setBusy(true);
    const result = await api(path, options);
    setBusy(false);
    if (result.ok) setData(result.data);
    setNotice(result.ok ? { text: done } : { tone: "error", text: result.message });
    return result;
  }

  const students = (data?.students ?? []).filter((student) => plain(`${student.name} ${student.email ?? ""}`).includes(plain(search.trim())));
  const waiting = (data?.students ?? []).filter((student) => student.approval === "waiting" && student.has_password).length;

  // Only who confirmed the e-mail and chose to receive news.
  const newsEmails = (data?.students ?? []).filter((student) => student.news && student.email).map((student) => student.email);

  async function copyNewsEmails() {
    try {
      await navigator.clipboard.writeText(newsEmails.join(", "));
      setNotice({ text: `${newsEmails.length === 1 ? "1 e-mail copiado" : `${newsEmails.length} e-mails copiados`}. Na mensagem, cole em Cco (cópia oculta).` });
    } catch {
      setNotice({ tone: "error", text: "O navegador não deixou copiar. Tente de novo." });
    }
  }

  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: "Alunos" }]}
      title="Alunos"
      description="O cadastro de cada aluno. A matrícula em um curso é feita na página do curso."
      actions={<Button to="/admin/alunos/novo">Novo aluno</Button>}
    >
      <Toast notice={notice} onClose={() => setNotice(null)} />
      {waiting > 0 && <Notice>{waiting === 1 ? "1 cadastro aguarda" : `${waiting} cadastros aguardam`} a sua aprovação.</Notice>}
      {loadError && <Notice tone="error">{loadError}</Notice>}
      {!data && !loadError && <p role="status">Carregando os alunos…</p>}
      {data?.students.length === 0 && <EmptyState title="Nenhum aluno cadastrado" description="Cadastre aqui ou cole a lista da turma na página do curso." />}
      {data?.students.length > 0 && (
        <Panel>
          <Field label="Procurar por nome ou e-mail" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          <p className="ui-muted">O convite leva um código para o aluno criar a senha e completar os dados. Quem se cadastra sozinho aparece aqui para a sua aprovação.</p>
          <div className="ui-actions">
            <Button variant="secondary" disabled={newsEmails.length === 0} onClick={copyNewsEmails}>Copiar e-mails para divulgação</Button>
            <p className="ui-muted">{newsEmails.length === 0 ? "Nenhum aluno aceitou receber novidades ainda." : `${newsEmails.length === 1 ? "1 aluno aceitou" : `${newsEmails.length} alunos aceitaram`} receber novidades por e-mail.`}</p>
          </div>
          <TableContainer>
            <Table className="text-left text-sm">
              <thead>
                <tr>
                  <th className="p-3">Aluno</th>
                  <th className="p-3">Cursos</th>
                  <th className="p-3">Acesso</th>
                  <th className="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="border-t border-slate-700">
                    <td className="p-3">
                      <span className="font-semibold">{student.name}</span>
                      <span className="ui-muted block">{student.email || "Sem e-mail"}</span>
                    </td>
                    <td className="p-3">
                      {student.courses.length === 0 && <span className="ui-muted">Nenhum</span>}
                      {student.courses.map((course) => (
                        <span key={course.id} className="block">
                          <Link className="underline" to={`/admin/cursos/${course.id}`}>{course.name}</Link>: {STATUS[course.status]}
                        </span>
                      ))}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {student.approval === "waiting" && <Badge>Aguarda aprovação</Badge>}
                      <span className="block">{student.has_password ? "E-mail validado" : "E-mail não validado"}</span>
                      <span className="ui-muted block">{student.complete ? "Dados completos" : "Dados incompletos"}</span>
                      {student.news && <span className="ui-muted block">Aceita novidades</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-4 whitespace-nowrap">
                        {student.approval === "waiting" && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}/aprovar`, { method: "POST" }, `Cadastro de ${student.name} aprovado.`)}>Aprovar</button>}
                        <Link className="py-2 underline" to={`/admin/alunos/${student.id}`}>Abrir cadastro</Link>
                        {data.emailEnabled && student.email && !student.has_password && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}/convite`, { method: "POST" }, `Convite enviado para ${student.email}.`)}>Enviar convite</button>}
                        {student.courses.length === 0 && <button type="button" className="py-2 underline" disabled={busy} onClick={() => setRemoving(student)}>Remover</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableContainer>
          {students.length === 0 && <p role="status">Nenhum aluno encontrado.</p>}
        </Panel>
      )}
      {removing && (
        <Dialog open title={`Remover ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="ui-muted mb-4">Os dados do aluno são apagados e não podem ser recuperados.</p>
          <Button
            disabled={busy}
            onClick={async () => {
              await run(`alunos/${removing.id}`, { method: "DELETE" }, `${removing.name} saiu do cadastro.`);
              setRemoving(null);
            }}
          >
            Remover aluno
          </Button>
        </Dialog>
      )}
    </PageTemplate>
  );
}
