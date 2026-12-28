import { useEffect, useId, useState } from "react";
import { Button, Dialog, Field, Notice, Select } from "@borgonove/ui";
import { SectionSelect } from "./ContentDialogs";
import { kindOf } from "./kindOf";
import { useCertificatesApi } from "./useCertificatesApi";

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Searches the materials of the other courses and links the chosen ones to a section. */
export default function LibraryDialog({ courseId, sections, section, busy, run, onClose }) {
  const api = useCertificatesApi();
  const [materials, setMaterials] = useState(null);
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [chosen, setChosen] = useState([]);
  const [sectionId, setSectionId] = useState(section.id);
  const [error, setError] = useState("");
  const fromId = useId();

  useEffect(() => {
    let active = true;
    api(`cursos/${courseId}/biblioteca`).then((result) => {
      if (!active) return;
      setMaterials(result.data.materials ?? []);
      setError(result.message);
    });
    return () => {
      active = false;
    };
  }, [api, courseId]);

  const courses = [...new Map((materials ?? []).map((item) => [item.course_id, item.course]))];
  const words = plain(search).split(/\s+/).filter(Boolean);
  const found = (materials ?? []).filter((item) => {
    const text = plain(`${item.title} ${item.file_name ?? ""} ${kindOf(item)}`);
    return (!from || String(item.course_id) === from) && words.every((word) => text.includes(word));
  });
  const toggle = (id) => setChosen((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));

  async function submit(event) {
    event.preventDefault();
    setError("");
    const done = chosen.length === 1 ? "Material vinculado." : `${chosen.length} materiais vinculados.`;
    const result = await run(`secoes/${sectionId}/vinculos`, { method: "POST", body: { materials: chosen } }, done);
    if (result.ok) onClose();
    else setError(result.message);
  }

  return (
    <Dialog open title="Buscar material de outro curso" onClose={onClose}>
      <form className="grid gap-5" onSubmit={submit}>
        <p className="ui-muted">O material fica nos dois cursos. Se você editar o título ou o conteúdo, a mudança vale para todos.</p>
        <Field label="Buscar" type="search" placeholder="Título, arquivo ou tipo, como vídeo" value={search} autoFocus onChange={(event) => setSearch(event.target.value)} />
        {courses.length > 1 && (
          <div className="ui-field">
            <label htmlFor={fromId}>Curso de origem</label>
            <Select id={fromId} value={from} onChange={(event) => setFrom(event.target.value)}>
              <option value="">Todos os cursos</option>
              {courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </Select>
          </div>
        )}
        {materials === null && <p role="status">Carregando os materiais…</p>}
        {materials !== null && found.length === 0 && !error && (
          <p className="ui-muted" role="status">{materials.length === 0 ? "Os outros cursos não têm material que já não esteja aqui." : "Nenhum material encontrado."}</p>
        )}
        {found.length > 0 && (
          <ul className="max-h-72 overflow-y-auto" aria-label="Materiais encontrados">
            {found.map((item) => (
              <li key={item.id} className="border-t border-slate-700">
                <label className="flex cursor-pointer items-center gap-3 py-3 pr-2">
                  <input type="checkbox" className="h-5 w-5 shrink-0" checked={chosen.includes(item.id)} onChange={() => toggle(item.id)} />
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{item.title}</span>
                    <span className="ui-muted block break-words text-sm">{kindOf(item)}, em {item.course}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <SectionSelect sections={sections} value={sectionId} onChange={setSectionId} />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-fit" disabled={busy || chosen.length === 0}>{busy ? "Aguarde…" : chosen.length > 1 ? `Vincular ${chosen.length} materiais` : "Vincular material"}</Button>
      </form>
    </Dialog>
  );
}
