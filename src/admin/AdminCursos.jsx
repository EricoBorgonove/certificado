import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAdminAuth } from "./useAdminAuth";
import { Button, EmptyState, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import CourseForm from "./CourseForm";
import SelfPacedForm from "./SelfPacedForm";
import { formatPeriod, useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

export default function AdminCursos() {
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const deleted = useLocation().state?.deleted;
  const { signOut } = useAdminAuth();
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState("");
  useTitle("Cursos e certificados");

  useEffect(() => {
    let active = true;
    api("cursos").then((result) => {
      if (!active) return;
      setCourses(result.data.courses ?? []);
      setError(result.message);
    });
    return () => {
      active = false;
    };
  }, [api]);

  async function create(form) {
    const result = await api("cursos", { method: "POST", body: form });
    if (result.ok) navigate(`/admin/cursos/${result.data.course.id}`);
    return result;
  }

  const newButtons = (
    <>
      <Button onClick={() => setCreating("dated")}>Novo curso</Button>
      <Button onClick={() => setCreating("free")}>Novo curso livre</Button>
    </>
  );

  return (
    <PageTemplate
      eyebrow="Área administrativa"
      title="Cursos e certificados"
      description="Cadastre o curso, matricule os alunos, faça a chamada e emita os certificados."
      actions={<>{!creating && courses?.length > 0 && newButtons}<Button to="/admin/alunos" variant="secondary">Alunos</Button><Button variant="secondary" onClick={signOut}>Sair</Button></>}
    >
      <Toast notice={deleted ? { text: `Curso excluído: ${deleted}.` } : null} onClose={() => navigate(".", { replace: true, state: null })} />
      {error && <Notice tone="error">{error}</Notice>}
      {creating && (
        <Panel title={creating === "free" ? "Novo curso livre" : "Novo curso"}>
          {creating === "free" && <p className="ui-muted">Sem data, chamada e certificado: o aluno se inscreve e já abre o texto e os materiais.</p>}
          {creating === "free" ? <SelfPacedForm onSave={create} submitLabel="Criar curso" /> : <CourseForm onSave={create} submitLabel="Criar curso" />}
          <Button variant="secondary" className="w-fit" onClick={() => setCreating("")}>Cancelar</Button>
        </Panel>
      )}
      {courses === null && <p role="status">Carregando os cursos…</p>}
      {courses?.length === 0 && !error && !creating && (
        <EmptyState title="Nenhum curso cadastrado" description="Crie o primeiro curso, com data e certificado ou livre, só com texto e materiais." action={<div className="ui-actions">{newButtons}</div>} />
      )}
      {courses?.length > 0 && (
        <ul className="grid gap-4">
          {courses.map((course) => (
            <li key={course.id}>
              <Link className="ui-card" to={`/admin/cursos/${course.id}`}>
                <h2>{course.name}</h2>
                <p className="ui-muted">
                  {course.self_paced
                    ? `Curso livre. ${Number(course.participants)} alunos.`
                    : `${formatPeriod(course.event_date, course.end_date)}, ${course.place}. ${Number(course.participants)} alunos, ${Number(course.issued)} certificados emitidos.`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageTemplate>
  );
}
