import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Button, Dialog, EmptyState, Field, Notice, PageTemplate, Panel, Select, Table, TableContainer, Toast } from "@borgonove/ui";
import { useTitle } from "../text";
import Pagination from "./Pagination";
import { STATUS } from "./status";
import { useCertificatesApi } from "./useCertificatesApi";

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The course filter leaves out the canceled enrollments, as the count of the course does. */
const activeCourses = (student) => student.courses.filter((course) => course.status !== "canceled");

const PAGE_SIZE = 20;
const TABS = [
  { approval: "approved", label: "Aprovados", to: "/admin/alunos" },
  { approval: "waiting", label: "Aguardando aprovação", to: "/admin/alunos/aguardando" },
];

/** The students of one situation: "approved" or "waiting" for the admin's approval. */
export default function AdminAlunos({ approval }) {
  const isWaiting = approval === "waiting";
  const api = useCertificatesApi();
  const [data, setData] = useState(null);
  const { state, pathname, search: query } = useLocation();
  const [notice, setNotice] = useState(state?.notice ?? null);
  const [loadError, setLoadError] = useState("");
  // In the address, so that coming back from a record returns to the same page.
  const [params, setParams] = useSearchParams();
  // The router updates the address with a delay, which would drop letters typed fast.
  const [search, setSearch] = useState(params.get("busca") ?? "");
  const courseId = params.get("curso") ?? "";
  const listRef = useRef(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  useTitle(isWaiting ? "Alunos aguardando aprovação" : "Alunos aprovados");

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

  const inTab = (data?.students ?? []).filter((student) => student.approval === approval);
  // Who signed up first is approved first. The approved ones come in alphabetical order.
  if (isWaiting) inTab.sort((a, b) => a.id - b.id);
  const courses = [...new Map((data?.students ?? []).flatMap(activeCourses).map((course) => [course.id, course.name]))].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const students = inTab.filter((student) =>
    plain(`${student.name} ${student.email ?? ""}`).includes(plain(search.trim())) &&
    (!courseId || activeCourses(student).some((course) => String(course.id) === courseId)));
  // Approving or removing the last one of a page leaves the address beyond the end.
  const lastPage = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(Number(params.get("pagina"))) || 1), lastPage);
  const visible = students.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /** Another filter starts again from the first page. */
  function changeFilter(name, value) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("pagina");
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace: true });
  }

  function changePage(next) {
    setParams((current) => {
      const changed = new URLSearchParams(current);
      changed.set("pagina", String(next));
      return changed;
    });
    listRef.current?.scrollIntoView({ block: "start" });
  }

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
      <nav aria-label="Situação do cadastro" className="flex flex-wrap gap-x-6 border-b border-slate-700">
        {TABS.map((tab) => (
          <Link
            key={tab.approval}
            to={tab.to}
            aria-current={tab.approval === approval ? "page" : undefined}
            className={`-mb-px border-b-2 py-3 font-semibold ${tab.approval === approval ? "border-cyan-300" : "ui-muted border-transparent"}`}
          >
            {tab.label}
            {data && ` (${data.students.filter((student) => student.approval === tab.approval).length})`}
          </Link>
        ))}
      </nav>
      {loadError && <Notice tone="error">{loadError}</Notice>}
      {!data && !loadError && <p role="status">Carregando os alunos…</p>}
      {data && inTab.length === 0 && (isWaiting
        ? <EmptyState title="Nenhum cadastro aguardando" description="Quem se cadastra sozinho no site aparece aqui para a sua aprovação." />
        : <EmptyState title="Nenhum aluno aprovado" description="Cadastre aqui ou cole a lista da turma na página do curso." />)}
      {inTab.length > 0 && (
        <Panel>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Procurar por nome ou e-mail" type="search" value={search} onChange={(event) => { setSearch(event.target.value); changeFilter("busca", event.target.value); }} />
            <div className="ui-field">
              <label htmlFor="filtro-curso">Curso</label>
              <Select id="filtro-curso" value={courseId} onChange={(event) => changeFilter("curso", event.target.value)}>
                <option value="">Todos os cursos</option>
                {courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </Select>
            </div>
          </div>
          <p className="ui-muted">
            {isWaiting
              ? "Quem se cadastrou sozinho no site, do mais antigo para o mais novo. Quem não confirma o e-mail em 7 dias sai da lista."
              : "O convite leva um código para o aluno criar a senha e completar os dados."}
          </p>
          {!isWaiting && (
            <div className="ui-actions">
              <Button variant="secondary" disabled={newsEmails.length === 0} onClick={copyNewsEmails}>Copiar e-mails para divulgação</Button>
              <p className="ui-muted">{newsEmails.length === 0 ? "Nenhum aluno aceitou receber novidades ainda." : `${newsEmails.length === 1 ? "1 aluno aceitou" : `${newsEmails.length} alunos aceitaram`} receber novidades por e-mail.`}</p>
            </div>
          )}
          <div ref={listRef} className="min-w-0 scroll-mt-28">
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
                  {visible.map((student) => (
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
                        <span className="block">{student.has_password ? "E-mail validado" : "E-mail não validado"}</span>
                        <span className="ui-muted block">{student.complete ? "Dados completos" : "Dados incompletos"}</span>
                        {student.news && <span className="ui-muted block">Aceita novidades</span>}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-4 whitespace-nowrap">
                          {isWaiting && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}/aprovar`, { method: "POST" }, `Cadastro de ${student.name} aprovado.`)}>Aprovar</button>}
                          <Link className="py-2 underline" to={`/admin/alunos/${student.id}`} state={{ from: pathname + query }}>Abrir cadastro</Link>
                          {data.emailEnabled && student.email && !student.has_password && <button type="button" className="py-2 underline" disabled={busy} onClick={() => run(`alunos/${student.id}/convite`, { method: "POST" }, `Convite enviado para ${student.email}.`)}>Enviar convite</button>}
                          {student.courses.length === 0 && <button type="button" className="py-2 underline" disabled={busy} onClick={() => setRemoving(student)}>Remover</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableContainer>
          </div>
          {students.length === 0 && <p role="status">Nenhum aluno encontrado.</p>}
          <Pagination page={page} pageSize={PAGE_SIZE} total={students.length} onChange={changePage} />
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
