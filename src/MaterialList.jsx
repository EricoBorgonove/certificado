import { formatSize, useText } from "./text";

/** Links and files of a course, as the student opens them. */
export default function MaterialList({ materials }) {
  const { t, language } = useText();
  return (
    <ul className="grid gap-1">
      {materials.map((material) => (
        <li key={material.id}>
          <a className="block break-words py-2" href={material.url ?? `/api/aluno/materiais/${material.id}`} target="_blank" rel="noreferrer">
            <span className="underline">{material.title}</span>{" "}
            <span className="ui-muted">({material.url ? t.link : `${material.fileName.split(".").pop().toUpperCase()}, ${formatSize(material.fileSize, language)}`})</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
