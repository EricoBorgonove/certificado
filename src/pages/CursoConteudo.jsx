import { Navigate, useParams } from "react-router-dom";
import { Button, Notice, PageTemplate, Panel } from "@borgonove/ui";
import { ItemList, ProgressBar } from "../CourseItems";
import { itemsOf, itemUrl } from "../materials";
import { useText, useTitle } from "../text";
import { useCourseContent } from "../useCourseContent";

/** Everything in one course, by section, and where the student stopped. Each item opens on its own page. */
export default function CursoConteudo() {
  const { id } = useParams();
  const { t } = useText();
  const [content] = useCourseContent(id);
  useTitle(content?.course ?? t.studentTitle);

  if (!content) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (content.error === "NAO_AUTENTICADO") return <Navigate to="/entrar" replace state={{ studentPage: `/aluno/cursos/${id}` }} />;

  const back = <Button to="/aluno" variant="secondary">{t.backToArea}</Button>;
  if (!content.ok) {
    return (
      <PageTemplate title={t.studentTitle} actions={back}>
        <Notice tone="error">{content.error === "CURSO_NAO_ENCONTRADO" ? t.noAccess : t.errorText}</Notice>
      </PageTemplate>
    );
  }
  const items = itemsOf(content.sections);
  const done = items.filter((item) => item.done).length;
  const next = items.find((item) => !item.done);
  return (
    <PageTemplate eyebrow={t.studentTitle} title={content.course} actions={back}>
      {items.length === 0 && <p className="ui-muted">{t.noMaterials}</p>}
      {items.length > 0 && (
        <Panel aria-label={t.progressLabel}>
          <ProgressBar done={done} total={items.length} />
          {next
            ? (
              <div className="ui-actions">
                <Button to={itemUrl(id, next)}>{done === 0 ? t.startCourse : t.continueCourse}</Button>
                <p className="ui-muted min-w-0 break-words">{t.nextItem(next.title)}</p>
              </div>
            )
            : <p className="font-semibold">{t.allDone}</p>}
        </Panel>
      )}
      {content.sections.map((section) => (
        <Panel key={section.id} title={section.title}>
          <ItemList items={section.items} courseId={id} />
        </Panel>
      ))}
    </PageTemplate>
  );
}
