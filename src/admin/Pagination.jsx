import { Button } from "@borgonove/ui";

/** Previous and next under a list that is already cut to the page. */
export default function Pagination({ page, pageSize, total, onChange }) {
  if (total <= pageSize) return null;
  const pages = Math.ceil(total / pageSize);
  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-4">
      <p className="ui-muted" role="status">
        {(page - 1) * pageSize + 1} a {Math.min(page * pageSize, total)} de {total}
      </p>
      <div className="ui-actions">
        <Button variant="secondary" disabled={page === 1} onClick={() => onChange(page - 1)}>Anterior</Button>
        <span className="text-sm">Página {page} de {pages}</span>
        <Button variant="secondary" disabled={page === pages} onClick={() => onChange(page + 1)}>Próxima</Button>
      </div>
    </nav>
  );
}
