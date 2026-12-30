import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import RichText from "@borgonove/ui/RichText";
import { youtubeEmbedUrl } from "../../shared/video";
import { ItemList, ProgressBar } from "../CourseItems";
import { itemsOf, itemUrl, materialKind } from "../materials";
import { studentApi } from "../studentApi";
import { formatSize, useText, useTitle } from "../text";
import { useCourseContent } from "../useCourseContent";

/** A text, read when it is opened: the list of the course does not bring it. */
function TextBody({ id }) {
  const { t } = useText();
  const [text, setText] = useState(null);

  useEffect(() => {
    let active = true;
    studentApi(`/textos/${id}`).then((data) => {
      if (active) setText(data);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (!text) return <p role="status">{t.loadingArea}</p>;
  return text.ok ? <RichText>{text.text}</RichText> : <Notice tone="error">{t.errorText}</Notice>;
}

function ItemBody({ item }) {
  const { t, language } = useText();
  const kind = materialKind(item);
  const file = `/api/aluno/materiais/${item.id}`;
  const external = (href, label) => <a className="ui-button ui-button--secondary w-fit" href={href} target="_blank" rel="noreferrer">{label}</a>;

  if (kind === "text") return <TextBody id={item.id} />;
  if (kind === "video") {
    return (
      <>
        <iframe
          className="aspect-video w-full rounded-lg border-0 bg-black"
          src={youtubeEmbedUrl(item.url)}
          title={item.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <p className="ui-muted text-sm">{t.videoTrouble} <a className="underline" href={item.url} target="_blank" rel="noreferrer">{t.openOnYoutube}</a>.</p>
      </>
    );
  }
  if (kind === "pdf") {
    return (
      <>
        {/* Phones do not show a PDF inside a page, or show only its first page. */}
        <iframe className="hidden h-[75vh] w-full rounded-lg border-0 bg-white md:block" src={file} title={item.title} />
        {external(file, `${t.openPdf} (${formatSize(item.fileSize, language)})`)}
      </>
    );
  }
  if (kind === "image") return <img src={file} alt={item.title} className="mx-auto h-auto max-w-full rounded-lg" />;
  if (kind === "file") return <a className="ui-button ui-button--primary w-fit max-w-full break-all" href={file}>{t.downloadFile} {item.fileName} ({formatSize(item.fileSize, language)})</a>;
  return external(item.url, t.openLink);
}

/** One item of a course: the video, the text or the file, with the list of the course beside it. */
export default function CursoMaterial() {
  const { id, itemId } = useParams();
  const { t } = useText();
  const navigate = useNavigate();
  const [content, updateItem] = useCourseContent(id);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const items = content?.ok ? itemsOf(content.sections) : [];
  const index = items.findIndex((entry) => String(entry.id) === itemId);
  const item = items[index];
  useTitle(item?.title ?? t.studentTitle);

  if (!content) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (content.error === "NAO_AUTENTICADO") return <Navigate to="/entrar" replace state={{ studentPage: `/aluno/cursos/${id}/materiais/${itemId}` }} />;

  const back = <Button to={`/aluno/cursos/${id}`} variant="secondary">{t.backToContent}</Button>;
  if (!item) {
    const error = content.ok ? t.noItem : content.error === "CURSO_NAO_ENCONTRADO" ? t.noAccess : t.errorText;
    return <PageTemplate title={t.studentTitle} actions={back}><Notice tone="error">{error}</Notice></PageTemplate>;
  }

  const [previous, next] = [items[index - 1], items[index + 1]];
  const done = items.filter((entry) => entry.done).length;

  async function mark(value) {
    setSaving(true);
    const { ok } = await studentApi(`/materiais/${item.id}/concluido`, { done: value }, "PUT");
    setSaving(false);
    if (!ok) return setNotice({ tone: "error", text: t.errorText });
    updateItem(item.id, { done: value });
    if (value && done + 1 === items.length) return setNotice({ text: t.allDone });
    setNotice(null);
    if (value && next) navigate(itemUrl(id, next));
    return undefined;
  }

  return (
    <PageTemplate width="wide" eyebrow={content.course} title={item.title} actions={back}>
      <Toast notice={notice} onClose={() => setNotice(null)} />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 gap-6">
          {/* grid-cols-1: a long line of code scrolls in its box instead of widening the page on a phone. Written only in Portuguese. The key keeps the player of one video out of the next. */}
          <Panel key={item.id} as="article" lang="pt-BR" className="grid-cols-1">
            <ItemBody item={item} />
            {item.description && <p className="whitespace-pre-line break-words">{item.description}</p>}
          </Panel>
          <div className="ui-actions">
            {item.done
              ? <><Badge tone="success">{t.done}</Badge><button type="button" className="py-2 underline" disabled={saving} onClick={() => mark(false)}>{t.undoDone}</button></>
              : <Button disabled={saving} onClick={() => mark(true)}>{next ? t.doneAndNext : t.markDone}</Button>}
          </div>
          {(previous || next) && (
            <nav aria-label={t.otherItems} className="flex flex-wrap justify-between gap-3">
              {previous && <Button to={itemUrl(id, previous)} variant="secondary">← {previous.title}</Button>}
              {next && <Button to={itemUrl(id, next)} variant="secondary" className="ml-auto">{next.title} →</Button>}
            </nav>
          )}
        </div>
        <Panel as="aside" title={t.courseContent}>
          <ProgressBar done={done} total={items.length} />
          {content.sections.map((section) => (
            <section key={section.id}>
              <h3 className="mb-2 break-words font-semibold">{section.title}</h3>
              <ItemList items={section.items} courseId={id} current={item.id} />
            </section>
          ))}
        </Panel>
      </div>
    </PageTemplate>
  );
}
