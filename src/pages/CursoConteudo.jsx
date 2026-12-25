import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Button, Notice, PageTemplate, Panel } from "@borgonove/ui";
import { studentApi } from "../studentApi";
import { formatSize, useText, useTitle } from "../text";

function Item({ item, courseId }) {
  const { t, language } = useText();
  const kind = item.isText ? t.text : item.url ? t.link : `${item.fileName.split(".").pop().toUpperCase()}, ${formatSize(item.fileSize, language)}`;
  const label = (
    <>
      <span className="min-w-0 break-words font-semibold underline">{item.title}</span>
      <span className="ui-muted whitespace-nowrap">{kind}</span>
    </>
  );
  const className = "flex items-baseline justify-between gap-4 py-3";
  return (
    <li className="border-t border-slate-700">
      {item.isText
        ? <Link className={className} to={`/aluno/cursos/${courseId}/textos/${item.id}`}>{label}</Link>
        : <a className={className} href={item.url ?? `/api/aluno/materiais/${item.id}`} target="_blank" rel="noreferrer">{label}</a>}
    </li>
  );
}

/** The content of one course, by section, for who is in it. */
export default function CursoConteudo() {
  const { id } = useParams();
  const { t } = useText();
  const [content, setContent] = useState(null);
  useTitle(content?.course ?? t.studentTitle);

  useEffect(() => {
    let active = true;
    studentApi(`/cursos/${encodeURIComponent(id)}/conteudo`).then((data) => {
      if (active) setContent(data);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (!content) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (content.error === "NAO_AUTENTICADO") return <Navigate to="/entrar" replace state={{ studentPage: `/aluno/cursos/${id}` }} />;
  if (content.error === "CADASTRO_INCOMPLETO") return <Navigate to="/aluno" replace />;

  const back = <Button to="/aluno" variant="secondary">{t.backToArea}</Button>;
  if (!content.ok) {
    return (
      <PageTemplate title={t.studentTitle} actions={back}>
        <Notice tone="error">{content.error === "CURSO_NAO_ENCONTRADO" ? t.noAccess : t.errorText}</Notice>
      </PageTemplate>
    );
  }
  return (
    <PageTemplate eyebrow={t.studentTitle} title={content.course} actions={back}>
      {content.sections.length === 0 && <p className="ui-muted">{t.noMaterials}</p>}
      {content.sections.map((section) => (
        <Panel key={section.id} title={section.title}>
          <ul>{section.items.map((item) => <Item key={item.id} item={item} courseId={id} />)}</ul>
        </Panel>
      ))}
    </PageTemplate>
  );
}
