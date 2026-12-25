import { useId, useState } from "react";
import { Button, Dialog, Field, Panel, Toast } from "@borgonove/ui";
import { extensionOf, MATERIAL_MAX_BYTES, MATERIAL_MAX_MB, MATERIAL_TYPES } from "../../shared/materials";
import { formatSize } from "../text";

const ACCEPT = Object.keys(MATERIAL_TYPES).map((extension) => `.${extension}`).join(",");

/** Links and files of a course, for the students who are in it. */
export default function Materials({ course, materials, busy, run }) {
  const [link, setLink] = useState({ title: "", url: "" });
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(null);
  const fileId = useId();

  async function addLink(event) {
    event.preventDefault();
    // Typed without the protocol, as "youtu.be/…".
    const url = /^[a-z]+:/i.test(link.url.trim()) ? link.url : `https://${link.url.trim()}`;
    const result = await run(`cursos/${course.id}/links`, { method: "POST", body: { title: link.title, url } }, () => `Link "${link.title}" incluído.`);
    if (result.ok) setLink({ title: "", url: "" });
  }

  async function addFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!Object.hasOwn(MATERIAL_TYPES, extensionOf(file.name))) return setError("Este tipo de arquivo não é aceito.");
    if (file.size > MATERIAL_MAX_BYTES) return setError(`O arquivo passa de ${MATERIAL_MAX_MB} MB. Coloque no Drive ou no YouTube e inclua o link.`);
    setError("");
    const name = title.trim() || file.name.replace(/\.[^.]+$/, "");
    const query = new URLSearchParams({ titulo: name, nome: file.name });
    const result = await run(`cursos/${course.id}/arquivos?${query}`, { method: "POST", file }, () => `Arquivo "${name}" incluído.`);
    if (result.ok) setTitle("");
  }

  return (
    <Panel title="Materiais">
      <p className="ui-muted">{course.self_paced ? "Aparecem na área do aluno para quem se inscreveu." : "Aparecem na área do aluno para quem está matriculado ou finalizado. Pré-matriculados e cancelados não veem."}</p>
      {materials.length > 0 && (
        <ul className="grid gap-1">
          {materials.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-slate-700 py-2">
              <span className="min-w-0 break-words">
                <a className="font-semibold underline" href={item.url ?? `/api/admin/certificados/materiais/${item.id}`} target="_blank" rel="noreferrer">{item.title}</a>
                <span className="ui-muted block break-all">{item.url ?? `${item.file_name}, ${formatSize(item.file_size)}`}</span>
              </span>
              <button type="button" className="py-2 underline" disabled={busy} aria-label={`Remover ${item.title}`} onClick={() => setRemoving(item)}>Remover</button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid items-start gap-8 md:grid-cols-2">
        <div className="grid gap-4">
          <h3 className="font-semibold">Enviar arquivo</h3>
          <Field label="Título do arquivo" hint="Em branco, usa o nome do arquivo." value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} />
          <label htmlFor={fileId} className="ui-button ui-button--secondary w-fit cursor-pointer focus-within:outline focus-within:outline-2">
            {busy ? "Aguarde…" : "Escolher e enviar"}
            <input id={fileId} type="file" accept={ACCEPT} className="sr-only" disabled={busy} onChange={addFile} />
          </label>
          <p className="ui-muted">PDF, PowerPoint, Word, Excel, imagem, texto ou ZIP, até {MATERIAL_MAX_MB} MB.</p>
          <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
        </div>
        <form className="grid gap-4" onSubmit={addLink}>
          <h3 className="font-semibold">Incluir link</h3>
          <Field label="Título do link" value={link.title} maxLength={160} required onChange={(event) => setLink({ ...link, title: event.target.value })} />
          <Field label="Endereço" hint="Vídeo, pasta do Drive ou site." value={link.url} maxLength={1000} required inputMode="url" onChange={(event) => setLink({ ...link, url: event.target.value })} />
          <Button type="submit" variant="secondary" className="w-fit" disabled={busy}>Incluir link</Button>
        </form>
      </div>
      {removing && (
        <Dialog open title={`Remover "${removing.title}"?`} onClose={() => setRemoving(null)}>
          <p className="ui-muted mb-4">{removing.url ? "O link sai da área do aluno." : "O arquivo é apagado e sai da área do aluno. Não dá para desfazer."}</p>
          <Button
            disabled={busy}
            onClick={async () => {
              await run(`materiais/${removing.id}`, { method: "DELETE" }, () => "Material removido.");
              setRemoving(null);
            }}
          >
            Remover material
          </Button>
        </Dialog>
      )}
    </Panel>
  );
}
