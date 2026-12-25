import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Button, Notice, PageTemplate, Panel } from "@borgonove/ui";
import RichText from "@borgonove/ui/RichText";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** One text of a course, with the way to the previous and the next ones. */
export default function CursoTexto() {
  const { id, textId } = useParams();
  const { t } = useText();
  const [page, setPage] = useState(null);
  useTitle(page?.text.title ?? t.studentTitle);

  useEffect(() => {
    let active = true;
    Promise.all([studentApi(`/cursos/${encodeURIComponent(id)}/conteudo`), studentApi(`/textos/${encodeURIComponent(textId)}`)]).then(([content, text]) => {
      if (active) setPage({ content, text });
    });
    return () => {
      active = false;
    };
  }, [id, textId]);

  if (!page) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  const { content, text } = page;
  if (text.error === "NAO_AUTENTICADO") return <Navigate to="/entrar" replace state={{ studentPage: `/aluno/cursos/${id}/textos/${textId}` }} />;
  if (text.error === "CADASTRO_INCOMPLETO") return <Navigate to="/aluno" replace />;

  const back = <Button to={`/aluno/cursos/${id}`} variant="secondary">{t.backToContent}</Button>;
  if (!text.ok || !content.ok) {
    return (
      <PageTemplate title={t.studentTitle} actions={back}>
        <Notice tone="error">{text.error === "MATERIAL_NAO_ENCONTRADO" ? t.noText : t.errorText}</Notice>
      </PageTemplate>
    );
  }
  const texts = content.sections.flatMap((section) => section.items).filter((item) => item.isText);
  const index = texts.findIndex((item) => String(item.id) === textId);
  const [previous, next] = [texts[index - 1], texts[index + 1]];
  const urlOf = (item) => `/aluno/cursos/${id}/textos/${item.id}`;
  return (
    <PageTemplate eyebrow={content.course} title={text.title} actions={back}>
      {/* Written only in Portuguese. */}
      <Panel as="article" lang="pt-BR"><RichText>{text.text}</RichText></Panel>
      {(previous || next) && (
        <nav aria-label={t.otherTexts} className="flex flex-wrap justify-between gap-3">
          {previous && <Button to={urlOf(previous)} variant="secondary">← {previous.title}</Button>}
          {next && <Button to={urlOf(next)} className="ml-auto">{next.title} →</Button>}
        </nav>
      )}
    </PageTemplate>
  );
}
