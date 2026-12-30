import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Badge, Button, Notice, PageTemplate, Panel } from "@borgonove/ui";
import RichText from "@borgonove/ui/RichText";
import { useTitle } from "../text";
import { useCertificatesApi } from "./useCertificatesApi";

/** A text of the course as the student reads it, hidden or not, with the way to the other texts. */
export default function AdminTextoPreview() {
  const { id, textId } = useParams();
  const api = useCertificatesApi();
  const [page, setPage] = useState(null);
  const base = `/admin/cursos/${id}/conteudo`;

  useEffect(() => {
    let active = true;
    Promise.all([api(`cursos/${id}/conteudo`), api(`materiais/${textId}/texto`)]).then(([content, text]) => {
      if (!active) return;
      const failed = [content, text].find((result) => !result.ok);
      if (failed) return setPage({ textId, error: failed.message });
      const { course, sections } = content.data;
      const texts = sections.flatMap((section) => section.items.filter((item) => item.is_text).map((item) => ({ ...item, section })));
      const index = texts.findIndex((item) => String(item.id) === textId);
      if (index < 0) return setPage({ textId, error: "Este texto não está mais neste curso." });
      return setPage({ textId, course, item: texts[index], previous: texts[index - 1], next: texts[index + 1], text: text.data.text });
    });
    return () => {
      active = false;
    };
  }, [api, id, textId]);

  // The page of the previous text stays only until the address changes.
  const current = page?.textId === textId ? page : null;
  useTitle(current?.item ? `Ver: ${current.item.title}` : "Ver texto");
  const back = <Button to={base} variant="secondary">Voltar para o conteúdo</Button>;

  if (!current) return <PageTemplate><p role="status">Carregando o texto…</p></PageTemplate>;
  if (current.error) return <PageTemplate title="Texto do curso" actions={back}><Notice tone="error">{current.error}</Notice></PageTemplate>;

  const { course, item, previous, next, text } = current;
  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: course.name, to: `/admin/cursos/${course.id}` }, { label: "Conteúdo", to: base }, { label: "Ver texto" }]}
      eyebrow={item.section.title}
      title={item.title}
      actions={<><Button to={`${base}/textos/${item.id}`}>Editar</Button>{back}</>}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="ui-muted">Assim o aluno lê este texto.</p>
        {Boolean(item.hidden || item.section.hidden) && <Badge>Oculto para os alunos</Badge>}
      </div>
      <Panel as="article" className="grid-cols-1"><RichText>{text}</RichText></Panel>
      {(previous || next) && (
        <nav aria-label="Outros textos" className="flex flex-wrap justify-between gap-3">
          {previous && <Button to={`${base}/textos/${previous.id}/ver`} variant="secondary">← {previous.title}</Button>}
          {next && <Button to={`${base}/textos/${next.id}/ver`} variant="secondary" className="ml-auto">{next.title} →</Button>}
        </nav>
      )}
    </PageTemplate>
  );
}
