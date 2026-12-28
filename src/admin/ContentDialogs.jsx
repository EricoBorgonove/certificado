import { useId, useState } from "react";
import { Button, Dialog, Field, Notice, Select, Textarea } from "@borgonove/ui";
import { DESCRIPTION_MAX, extensionOf, MATERIAL_MAX_BYTES, MATERIAL_MAX_MB, MATERIAL_TYPES } from "../../shared/materials";
import { youtubeEmbedUrl } from "../../shared/video";

const ACCEPT = Object.keys(MATERIAL_TYPES).map((extension) => `.${extension}`).join(",");

/** The section of an item: choosing another moves the item there. */
export function SectionSelect({ sections, value, onChange }) {
  const id = useId();
  return (
    <div className="ui-field">
      <label htmlFor={id}>Seção</label>
      <Select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {sections.map((section) => <option key={section.id} value={section.id}>{section.title}</option>)}
      </Select>
    </div>
  );
}

function DescriptionField({ value, onChange }) {
  const id = useId();
  return (
    <div className="ui-field">
      <label htmlFor={id}>Descrição (opcional)</label>
      <Textarea id={id} rows={3} maxLength={DESCRIPTION_MAX} value={value} onChange={(event) => onChange(event.target.value)} aria-describedby={`${id}-help`} />
      <p id={`${id}-help`} className="ui-muted">Aparece junto do material, na página do aluno.</p>
    </div>
  );
}

/** Before changing what is also in other courses. */
export function SharedNotice({ item }) {
  if (!(item?.uses > 1)) return null;
  return <Notice>Este material está em {item.uses} cursos. O que você mudar aqui, menos a seção, vale para todos.</Notice>;
}

/** A form in a dialog, which closes only after saving. `save` resolves to { ok, message }. */
function FormDialog({ title, submitLabel, busy, save, onClose, children }) {
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const result = await save();
    if (result.ok) onClose();
    else setError(result.message);
  }
  return (
    <Dialog open title={title} onClose={onClose}>
      <form className="grid gap-5" onSubmit={submit} onChange={() => setError("")}>
        {children}
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-fit" disabled={busy}>{busy ? "Aguarde…" : submitLabel}</Button>
      </form>
    </Dialog>
  );
}

/** Creates a section or, with one, renames it. */
export function SectionDialog({ courseId, section, busy, run, onClose }) {
  const [title, setTitle] = useState(section?.title ?? "");
  const save = () =>
    section
      ? run(`secoes/${section.id}`, { method: "PATCH", body: { title } }, "Seção renomeada.")
      : run(`cursos/${courseId}/secoes`, { method: "POST", body: { title } }, "Seção criada.");
  return (
    <FormDialog title={section ? "Renomear seção" : "Nova seção"} submitLabel={section ? "Salvar" : "Criar seção"} busy={busy} save={save} onClose={onClose}>
      <Field label="Nome da seção" hint="Como Aula 1 ou Materiais de apoio." value={title} maxLength={160} required autoFocus onChange={(event) => setTitle(event.target.value)} />
    </FormDialog>
  );
}

/** A link or, with `video`, a YouTube video, which plays on the student's page. */
export function LinkDialog({ sections, section, item, video = false, busy, run, onClose }) {
  const [form, setForm] = useState({ title: item?.title ?? "", url: item?.url ?? "", description: item?.description ?? "", sectionId: section.id });
  const name = video ? "vídeo" : "link";
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  function save() {
    // Typed without the protocol, as "youtu.be/…".
    const url = /^[a-z]+:/i.test(form.url.trim()) ? form.url : `https://${form.url.trim()}`;
    if (video && !youtubeEmbedUrl(url)) return { ok: false, message: "Este não é o endereço de um vídeo do YouTube. Abra o vídeo, toque em Compartilhar e copie o link." };
    return item
      ? run(`materiais/${item.id}`, { method: "PATCH", body: { ...form, url } }, video ? "Vídeo salvo." : "Link salvo.")
      : run(`secoes/${form.sectionId}/links`, { method: "POST", body: { title: form.title, url, description: form.description } }, video ? "Vídeo incluído." : "Link incluído.");
  }
  return (
    <FormDialog title={`${item ? "Editar" : "Adicionar"} ${name}`} submitLabel={item ? "Salvar" : "Adicionar"} busy={busy} save={save} onClose={onClose}>
      <SharedNotice item={item} />
      <Field label={`Título do ${name}`} value={form.title} maxLength={160} required autoFocus onChange={change("title")} />
      <Field label={video ? "Link do YouTube" : "Endereço"} hint={video ? "O vídeo precisa estar Público ou Não listado. Privado não abre para o aluno." : "Pasta do Drive ou site."} value={form.url} maxLength={1000} required inputMode="url" onChange={change("url")} />
      <DescriptionField value={form.description} onChange={(description) => setForm({ ...form, description })} />
      <SectionSelect sections={sections} value={form.sectionId} onChange={(sectionId) => setForm({ ...form, sectionId })} />
    </FormDialog>
  );
}

/** Sends a file or, with one already sent, changes its title, description and section. */
export function FileDialog({ sections, section, item, busy, run, onClose }) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [sectionId, setSectionId] = useState(section.id);
  const [file, setFile] = useState(null);
  const fileId = useId();

  async function save() {
    if (item) return run(`materiais/${item.id}`, { method: "PATCH", body: { title, description, sectionId } }, "Arquivo salvo.");
    if (!file) return { ok: false, message: "Escolha um arquivo." };
    if (!Object.hasOwn(MATERIAL_TYPES, extensionOf(file.name))) return { ok: false, message: "Este tipo de arquivo não é aceito." };
    if (file.size > MATERIAL_MAX_BYTES) return { ok: false, message: `O arquivo passa de ${MATERIAL_MAX_MB} MB. Coloque no Drive ou no YouTube e inclua o link.` };
    const query = new URLSearchParams({ titulo: title.trim() || file.name.replace(/\.[^.]+$/, ""), nome: file.name, descricao: description });
    return run(`secoes/${sectionId}/arquivos?${query}`, { method: "POST", file }, "Arquivo incluído.");
  }

  return (
    <FormDialog title={item ? "Editar arquivo" : "Adicionar arquivo"} submitLabel={item ? "Salvar" : "Enviar arquivo"} busy={busy} save={save} onClose={onClose}>
      <SharedNotice item={item} />
      {!item && (
        <div className="grid gap-2">
          <label htmlFor={fileId} className="ui-button ui-button--secondary w-fit cursor-pointer focus-within:outline focus-within:outline-2">
            {file ? "Trocar arquivo" : "Escolher arquivo"}
            <input id={fileId} type="file" accept={ACCEPT} className="sr-only" aria-describedby={`${fileId}-help`} onChange={(event) => setFile(event.target.files?.[0] ?? file)} />
          </label>
          <p id={`${fileId}-help`} className="ui-muted break-words" role="status">{file ? file.name : `PDF, PowerPoint, Word, Excel, imagem, texto ou ZIP, até ${MATERIAL_MAX_MB} MB.`}</p>
        </div>
      )}
      <Field label="Título do arquivo" hint={item ? undefined : "Em branco, usa o nome do arquivo."} value={title} maxLength={160} required={Boolean(item)} onChange={(event) => setTitle(event.target.value)} />
      <DescriptionField value={description} onChange={setDescription} />
      <SectionSelect sections={sections} value={sectionId} onChange={setSectionId} />
    </FormDialog>
  );
}
