import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Button, Notice, PageTemplate, Panel } from "@borgonove/ui";
import RichText from "@borgonove/ui/RichText";
import MaterialList from "../MaterialList";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** The text and the materials of one course, for who is in it. */
export default function CursoConteudo() {
  const { id } = useParams();
  const { t } = useText();
  const [page, setPage] = useState(null);
  const item = page?.area.courses?.find(({ courseId }) => String(courseId) === id);
  useTitle(item?.course ?? t.studentTitle);

  useEffect(() => {
    let active = true;
    Promise.all([studentApi(), studentApi(`/cursos/${encodeURIComponent(id)}/texto`)]).then(([area, content]) => {
      if (active) setPage({ area, content });
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (!page) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (page.area.ok && !page.area.authenticated) return <Navigate to="/entrar" replace state={{ studentPage: `/aluno/cursos/${id}` }} />;

  const back = <Button to="/aluno" variant="secondary">{t.backToArea}</Button>;
  if (!item || !page.content.ok) {
    return (
      <PageTemplate title={t.studentTitle} actions={back}>
        <Notice tone="error">{page.content.error === "CURSO_NAO_ENCONTRADO" ? t.noAccess : t.errorText}</Notice>
      </PageTemplate>
    );
  }
  return (
    <PageTemplate eyebrow={t.studentTitle} title={item.course} actions={back}>
      {/* Written only in Portuguese. */}
      {page.content.text && <Panel as="article" lang="pt-BR"><RichText>{page.content.text}</RichText></Panel>}
      {item.materials.length > 0 && <Panel title={t.materials}><MaterialList materials={item.materials} /></Panel>}
      {!page.content.text && item.materials.length === 0 && <p className="ui-muted">{t.noMaterials}</p>}
    </PageTemplate>
  );
}
