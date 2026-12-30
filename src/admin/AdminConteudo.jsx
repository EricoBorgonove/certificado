import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Dialog, EmptyState, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { formatSize, useTitle } from "../text";
import { FileDialog, LinkDialog, SectionDialog } from "./ContentDialogs";
import { isVideo, kindOf } from "./kindOf";
import LibraryDialog from "./LibraryDialog";
import { useCertificatesApi } from "./useCertificatesApi";

const LINK_BUTTON = "py-2 underline disabled:no-underline disabled:opacity-40";

/** Up and down, for a section or an item. */
function MoveButtons({ title, first, last, busy, onMove }) {
  return (
    <span className="whitespace-nowrap">
      <button type="button" className={`${LINK_BUTTON} px-2 no-underline`} disabled={busy || first} aria-label={`Subir ${title}`} title="Subir" onClick={() => onMove("up")}>↑</button>
      <button type="button" className={`${LINK_BUTTON} px-2 no-underline`} disabled={busy || last} aria-label={`Descer ${title}`} title="Descer" onClick={() => onMove("down")}>↓</button>
    </span>
  );
}

function Item({ item, first, last, busy, textUrl, run, onEdit, onRemove }) {
  const navigate = useNavigate();
  const edit = () => (item.is_text ? navigate(textUrl) : onEdit());
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 border-t border-slate-700 py-2">
      <div className="min-w-0 flex-1 basis-64">
        <p className="flex flex-wrap items-center gap-2 break-words font-semibold">
          {item.title}
          {Boolean(item.hidden) && <Badge>Oculto</Badge>}
          {item.uses > 1 && <Badge>Em {item.uses} cursos</Badge>}
        </p>
        <p className="ui-muted break-all">
          {kindOf(item)}
          {item.url && <>: <a className="underline" href={item.url} target="_blank" rel="noreferrer">{item.url}</a></>}
          {item.file_name && <>: <a className="underline" href={`/api/admin/certificados/materiais/${item.id}`} target="_blank" rel="noreferrer">{item.file_name}</a>, {formatSize(item.file_size)}</>}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4">
        {Boolean(item.is_text) && <Link className={LINK_BUTTON} to={`${textUrl}/ver`} aria-label={`Ver ${item.title}`}>Ver</Link>}
        <button type="button" className={LINK_BUTTON} disabled={busy} aria-label={`Editar ${item.title}`} onClick={edit}>Editar</button>
        <button
          type="button"
          className={LINK_BUTTON}
          disabled={busy}
          aria-label={`${item.hidden ? "Mostrar" : "Ocultar"} ${item.title}`}
          onClick={() => run(`materiais/${item.id}`, { method: "PATCH", body: { hidden: !item.hidden } }, item.hidden ? `"${item.title}" aparece para os alunos.` : `"${item.title}" não aparece mais para os alunos.`)}
        >
          {item.hidden ? "Mostrar" : "Ocultar"}
        </button>
        <button type="button" className={LINK_BUTTON} disabled={busy} aria-label={`Remover ${item.title}`} onClick={onRemove}>Remover</button>
        <MoveButtons title={item.title} first={first} last={last} busy={busy} onMove={(direction) => run(`materiais/${item.id}/mover`, { method: "POST", body: { direction } })} />
      </div>
    </li>
  );
}

/** Asks before deleting a section or an item. */
function RemoveDialog({ target, busy, onConfirm, onClose }) {
  const { section, item } = target;
  const total = section?.items.length ?? 0;
  const shared = section?.items.some((entry) => entry.uses > 1) ? " O que está em outros cursos continua neles." : "";
  const explanation = item
    ? item.uses > 1
      ? "Sai só deste curso e continua nos outros em que está."
      : `${kindOf(item)} removido sai da área do aluno. Não dá para desfazer.`
    : total === 0
      ? "A seção está vazia."
      : `${total === 1 ? "O item que está nela também é apagado" : `Os ${total} itens que estão nela também são apagados`}. Não dá para desfazer.${shared}`;
  return (
    <Dialog open title={`Remover "${(section ?? item).title}"?`} onClose={onClose}>
      <p className="ui-muted mb-4">{explanation}</p>
      <Button disabled={busy} onClick={onConfirm}>{section ? "Remover seção" : "Remover"}</Button>
    </Dialog>
  );
}

/** The content of a course: sections with videos, texts, files and links, in the order the students see. */
export default function AdminConteudo() {
  const { id } = useParams();
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [content, setContent] = useState(null);
  // The text page comes back with its message.
  const [notice, setNotice] = useState(state?.notice ? { text: state.notice } : null);
  const [busy, setBusy] = useState(false);
  // { type: "section" | "video" | "link" | "file" | "library" | "remove", section?, item? }
  const [dialog, setDialog] = useState(null);
  useTitle(content ? `Conteúdo: ${content.course.name}` : "Conteúdo do curso");

  useEffect(() => {
    let active = true;
    api(`cursos/${id}/conteudo`).then((result) => {
      if (!active) return;
      if (result.ok) setContent(result.data);
      else setNotice({ tone: "error", text: result.message });
    });
    return () => {
      active = false;
    };
  }, [api, id]);

  // Shown once: reloading the page does not repeat it.
  useEffect(() => {
    if (state?.notice) navigate(".", { replace: true, state: null });
  }, [state, navigate]);

  /** Every change answers with the updated content, shown right away. */
  async function run(path, options, done) {
    setBusy(true);
    const result = await api(path, options);
    setBusy(false);
    if (result.ok) setContent(result.data);
    setNotice(result.ok ? done && { text: done } : { tone: "error", text: result.message });
    return result;
  }

  /** The dialog shows its own errors: the message of run() would stay behind it. */
  async function runInDialog(...args) {
    const result = await run(...args);
    if (!result.ok) setNotice(null);
    return result;
  }

  if (!content) {
    return (
      <PageTemplate>
        {notice?.tone === "error" ? <Notice tone="error">{notice.text}</Notice> : <p role="status">Carregando o conteúdo…</p>}
      </PageTemplate>
    );
  }

  const { course, sections } = content;
  const close = () => setDialog(null);
  const textUrl = (textId) => `/admin/cursos/${course.id}/conteudo/textos/${textId}`;
  const newSection = <Button onClick={() => setDialog({ type: "section" })}>Nova seção</Button>;

  async function remove() {
    const { section, item } = dialog;
    await run(section ? `secoes/${section.id}` : `materiais/${item.id}`, { method: "DELETE" }, section ? "Seção removida." : "Item removido.");
    close();
  }

  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: course.name, to: `/admin/cursos/${course.id}` }, { label: "Conteúdo" }]}
      title="Conteúdo do curso"
      description={`${course.name}. ${course.self_paced ? "Aparece na área do aluno para quem se inscreveu." : "Aparece na área do aluno para quem está matriculado ou finalizado."}`}
      actions={sections.length > 0 && newSection}
    >
      <Toast notice={notice} onClose={() => setNotice(null)} />

      {sections.length === 0 && <EmptyState title="Comece pela primeira seção" description="Uma seção reúne vídeos, textos, arquivos e links, como Aula 1 ou Materiais de apoio." action={newSection} />}

      {sections.map((section, index) => (
        <Panel key={section.id} aria-labelledby={`section-${section.id}`}>
          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 id={`section-${section.id}`} className="break-words text-xl font-bold">{section.title}</h2>
              {Boolean(section.hidden) && <Badge>Oculta para os alunos</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4">
              <button type="button" className={LINK_BUTTON} disabled={busy} aria-label={`Renomear ${section.title}`} onClick={() => setDialog({ type: "section", section })}>Renomear</button>
              <button
                type="button"
                className={LINK_BUTTON}
                disabled={busy}
                aria-label={`${section.hidden ? "Mostrar" : "Ocultar"} ${section.title}`}
                onClick={() => run(`secoes/${section.id}`, { method: "PATCH", body: { hidden: !section.hidden } }, section.hidden ? `"${section.title}" aparece para os alunos.` : `"${section.title}" não aparece mais para os alunos.`)}
              >
                {section.hidden ? "Mostrar" : "Ocultar"}
              </button>
              <button type="button" className={LINK_BUTTON} disabled={busy} aria-label={`Remover ${section.title}`} onClick={() => setDialog({ type: "remove", section })}>Remover</button>
              <MoveButtons title={section.title} first={index === 0} last={index === sections.length - 1} busy={busy} onMove={(direction) => run(`secoes/${section.id}/mover`, { method: "POST", body: { direction } })} />
            </div>
          </header>

          {section.items.length === 0
            ? <p className="ui-muted">Seção vazia: os alunos só veem a seção depois do primeiro item.</p>
            : (
              <ul>
                {section.items.map((item, position) => (
                  <Item
                    key={item.id}
                    item={item}
                    first={position === 0}
                    last={position === section.items.length - 1}
                    busy={busy}
                    textUrl={textUrl(item.id)}
                    run={run}
                    onEdit={() => setDialog({ type: isVideo(item) ? "video" : item.url ? "link" : "file", section, item })}
                    onRemove={() => setDialog({ type: "remove", item })}
                  />
                ))}
              </ul>
            )}

          <div className="ui-actions">
            <Button variant="secondary" aria-label={`Adicionar vídeo em ${section.title}`} onClick={() => setDialog({ type: "video", section })}>+ Vídeo</Button>
            <Button variant="secondary" aria-label={`Adicionar texto em ${section.title}`} onClick={() => navigate(`${textUrl("novo")}?secao=${section.id}`)}>+ Texto</Button>
            <Button variant="secondary" aria-label={`Adicionar arquivo em ${section.title}`} onClick={() => setDialog({ type: "file", section })}>+ Arquivo</Button>
            <Button variant="secondary" aria-label={`Adicionar link em ${section.title}`} onClick={() => setDialog({ type: "link", section })}>+ Link</Button>
            <Button variant="secondary" aria-label={`Buscar material de outro curso para ${section.title}`} onClick={() => setDialog({ type: "library", section })}>Buscar material</Button>
          </div>
        </Panel>
      ))}

      {dialog?.type === "section" && <SectionDialog courseId={course.id} section={dialog.section} busy={busy} run={runInDialog} onClose={close} />}
      {(dialog?.type === "link" || dialog?.type === "video") && <LinkDialog video={dialog.type === "video"} sections={sections} section={dialog.section} item={dialog.item} busy={busy} run={runInDialog} onClose={close} />}
      {dialog?.type === "file" && <FileDialog sections={sections} section={dialog.section} item={dialog.item} busy={busy} run={runInDialog} onClose={close} />}
      {dialog?.type === "library" && <LibraryDialog courseId={course.id} sections={sections} section={dialog.section} busy={busy} run={runInDialog} onClose={close} />}
      {dialog?.type === "remove" && <RemoveDialog target={dialog} busy={busy} onConfirm={remove} onClose={close} />}
    </PageTemplate>
  );
}
