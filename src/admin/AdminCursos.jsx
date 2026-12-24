import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAdminAuth } from "./useAdminAuth";
import { Button, EmptyState, Notice, PageTemplate, Panel } from "@borgonove/ui";
import CourseForm from "./CourseForm";
import { formatPeriod, useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

export default function AdminCursos() {
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const { signOut } = useAdminAuth();
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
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

  const newButton = <Button onClick={() => setCreating(true)}>Novo curso</Button>;

  return (
    <PageTemplate
      eyebrow="Área administrativa"
      title="Cursos e certificados"
      description="Cadastre o curso, matricule os alunos, faça a chamada e emita os certificados."
      actions={<>{!creating && courses?.length > 0 && newButton}<Button to="/admin/alunos" variant="secondary">Alunos</Button><Button variant="secondary" onClick={signOut}>Sair</Button></>}
    >
      {error && <Notice tone="error">{error}</Notice>}
      {creating && (
        <Panel title="Novo curso">
          <CourseForm onSave={create} submitLabel="Criar curso" />
        </Panel>
      )}
      {courses === null && <p role="status">Carregando os cursos…</p>}
      {courses?.length === 0 && !error && !creating && (
        <EmptyState title="Nenhum curso cadastrado" description="Crie o primeiro curso para emitir os certificados." action={newButton} />
      )}
      {courses?.length > 0 && (
        <ul className="grid gap-4">
          {courses.map((course) => (
            <li key={course.id}>
              <Link className="ui-card" to={`/admin/cursos/${course.id}`}>
                <h2>{course.name}</h2>
                <p className="ui-muted">
                  {formatPeriod(course.event_date, course.end_date)}, {course.place}. {Number(course.participants)} alunos, {Number(course.issued)} certificados emitidos.
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageTemplate>
  );
}
