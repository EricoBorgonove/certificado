import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, Dialog, Field, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { COURSE_TEXT_MAX } from "../../shared/materials";
import { useTitle } from "../text";
import { SectionSelect, SharedNotice } from "./ContentDialogs";
import { uploadTextImage } from "./textImage";
import { useCertificatesApi } from "./useCertificatesApi";

const RichTextEditor = lazy(() => import("@borgonove/ui/RichTextEditor"));
const ID = "course-text";

function TextForm({ course, sections, item, saved, onLeave, api }) {
  const [form, setForm] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const changed = form.title.trim() !== saved.title || form.text.trim() !== saved.text || form.sectionId !== saved.sectionId;
  const tooLong = form.text.trim().length > COURSE_TEXT_MAX;

  useEffect(() => {
    if (!changed) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function save(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const { title, text, sectionId } = form;
    const result = item
      ? await api(`materiais/${item.id}`, { method: "PATCH", body: { title, text, sectionId } })
      : await api(`secoes/${sectionId}/textos`, { method: "POST", body: { title, text } });
    if (result.ok) return onLeave(`Texto "${title.trim()}" salvo.`);
    setBusy(false);
    return setError(result.message);
  }

  return (
    <PageTemplate
      breadcrumbs={[{ label: "Cursos", to: "/admin" }, { label: course.name, to: `/admin/cursos/${course.id}` }, { label: "Conteúdo", to: `/admin/cursos/${course.id}/conteudo` }, { label: item ? "Editar texto" : "Novo texto" }]}
      title={item ? "Editar texto" : "Novo texto"}
    >
      <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
      <Panel as="form" onSubmit={save}>
        <SharedNotice item={item} />
        <Field label="Título do texto" value={form.title} maxLength={160} required onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <SectionSelect sections={sections} value={form.sectionId} onChange={(sectionId) => setForm({ ...form, sectionId })} />
        <div className="ui-field">
          <span id={`${ID}-label`} className="text-sm font-semibold">Texto</span>
          <Suspense fallback={<p role="status">Carregando o editor…</p>}>
            <RichTextEditor id={ID} value={form.text} onChange={(text) => setForm((current) => ({ ...current, text }))} uploadImage={(file) => uploadTextImage(api, file)} labelledBy={`${ID}-label`} describedBy={`${ID}-help`} invalid={tooLong} />
          </Suspense>
          <p id={`${ID}-help`} className="ui-muted">Selecione o texto e use os botões para formatar. Para pôr uma imagem, use o botão Imagem, cole ou arraste para o texto.</p>
        </div>
        <div className="ui-actions">
          <Button type="submit" disabled={busy || !changed || tooLong || !form.text.trim()}>{busy ? "Salvando…" : "Salvar e voltar"}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => (changed ? setLeaving(true) : onLeave())}>Cancelar</Button>
          <p className="ui-muted" role="status">
            {tooLong ? `O texto passou do limite de ${COURSE_TEXT_MAX.toLocaleString("pt-BR")} caracteres.` : changed ? "Há alterações não salvas." : ""}
          </p>
        </div>
      </Panel>
      {leaving && (
        <Dialog open title="Sair sem salvar?" closeLabel="Continuar editando" onClose={() => setLeaving(false)}>
          <p className="ui-muted mb-4">O que você mudou neste texto será perdido.</p>
          <Button onClick={() => onLeave()}>Sair sem salvar</Button>
        </Dialog>
      )}
    </PageTemplate>
  );
}

/** Writes a text of the course: a new one, in the section of the address, or one already saved. */
export default function AdminTexto() {
  const { id, textId } = useParams();
  const [params] = useSearchParams();
  const sectionId = Number(params.get("secao"));
  const isNew = textId === "novo";
  const api = useCertificatesApi();
  const navigate = useNavigate();
  const [page, setPage] = useState(null);
  useTitle(isNew ? "Novo texto" : "Editar texto");

  useEffect(() => {
    let active = true;
    Promise.all([api(`cursos/${id}/conteudo`), isNew ? null : api(`materiais/${textId}/texto`)]).then(([content, text]) => {
      if (!active) return;
      const failed = [content, text].find((result) => result && !result.ok);
      if (failed) return setPage({ error: failed.message });
      const { course, sections } = content.data;
      const item = sections.flatMap((section) => section.items).find((entry) => String(entry.id) === textId);
      const section = sections.find((entry) => entry.id === (isNew ? sectionId : item?.section_id));
      if (!section) return setPage({ error: "Esta seção ou este texto não existe mais. Volte para o conteúdo do curso." });
      return setPage({ course, sections, item, saved: { title: item?.title ?? "", text: text?.data.text ?? "", sectionId: section.id } });
    });
    return () => {
      active = false;
    };
  }, [api, id, textId, isNew, sectionId]);

  const back = `/admin/cursos/${id}/conteudo`;
  if (!page) return <PageTemplate><p role="status">Carregando o texto…</p></PageTemplate>;
  if (page.error) {
    return (
      <PageTemplate title="Texto do curso" actions={<Button to={back} variant="secondary">Voltar para o conteúdo</Button>}>
        <Notice tone="error">{page.error}</Notice>
      </PageTemplate>
    );
  }
  return <TextForm {...page} api={api} onLeave={(notice) => navigate(back, { state: notice && { notice } })} />;
}
