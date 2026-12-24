import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Dialog, EmptyState, Field, Notice, PageTemplate, Panel, Table, TableContainer } from "@borgonove/ui";
import { useTitle } from "../text";
import { STATUS } from "./status";
import { useCertificatesApi } from "./useCertificatesApi";

const EMPTY = { name: "", email: "" };
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default function AdminAlunos() {
  const api = useCertificatesApi();
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  // The student in the form: without id, a new one.
  const [editing, setEditing] = useState(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle("Alunos");

  useEffect(() => {
    let active = true;
    api("alunos").then((result) => {
      if (!active) return;
      if (result.ok) setData(result.data);
      else setNotice({ tone: "error", text: result.message });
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

  async function save(event) {
    event.preventDefault();
    const { id, name, email } = editing;
    const result = await run(id ? `alunos/${id}` : "alunos", { method: id ? "PUT" : "POST", body: { name, email } }, `${name.trim()} salvo.`);
    if (result.ok) setEditing(null);
    else setFormError(result.message);
  }

  function open(student) {
    setFormError("");
    setEditing({ ...student, email: student.email ?? "" });
  }

  const students = (data?.students ?? []).filter((student) => plain(`${student.name} ${student.email ?? ""}`).includes(plain(search.trim())));
  const original = editing?.id && data.students.find((student) => student.id === editing.id);

  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: "Alunos" }]}
      title="Alunos"
      description="O cadastro de cada aluno. A matrícula em um curso é feita na página do curso."
      actions={<Button onClick={() => open(EMPTY)}>Novo aluno</Button>}
    >
      {notice && !editing && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {!data && !notice && <p role="status">Carregando os alunos…</p>}
      {data?.students.length === 0 && <EmptyState title="Nenhum aluno cadastrado" description="Cadastre aqui ou cole a lista da turma na página do curso." />}
      {data?.students.length > 0 && (
        <Panel>
          <Field label="Procurar por nome ou e-mail" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          <p className="ui-muted">O convite leva o link para o aluno criar a senha. Ele também consegue sozinho, em “Primeiro acesso ou esqueci a senha”.</p>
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
                    <td className="p-3 whitespace-nowrap">{student.has_password ? "Senha criada" : "Sem senha"}</td>
                    <td className="p-3">
                      <div className="flex gap-4 whitespace-nowrap">
                        <button type="button" className="py-2 underline" onClick={() => open(student)}>Editar</button>
                        {data.emailEnabled && student.email && !student.has_password && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}/convite`, { method: "POST" }, `Convite enviado para ${student.email}.`)}>Enviar convite</button>}
                        {student.courses.length === 0 && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}`, { method: "DELETE" }, `${student.name} saiu do cadastro.`)}>Remover</button>}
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
      {editing && (
        <Dialog open title={editing.id ? "Editar aluno" : "Novo aluno"} onClose={() => setEditing(null)}>
          <form className="grid gap-4" onSubmit={save}>
            {formError && <Notice tone="error">{formError}</Notice>}
            <Field label="Nome completo" hint="Como deve sair no certificado." value={editing.name} maxLength={120} required onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
            <Field
              label="E-mail"
              type="email"
              hint={original?.has_password ? "Se mudar o e-mail, o aluno precisa criar a senha de novo." : "É o login do aluno. Sem e-mail, ele não acessa a área."}
              value={editing.email}
              maxLength={254}
              onChange={(event) => setEditing({ ...editing, email: event.target.value })}
            />
            <Button type="submit" className="w-fit" disabled={busy}>Salvar</Button>
          </form>
        </Dialog>
      )}
    </PageTemplate>
  );
}
