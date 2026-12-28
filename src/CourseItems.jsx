import { Link } from "react-router-dom";
import { itemUrl, materialKind } from "./materials";
import { formatSize, useText } from "./text";

const ICONS = {
  video: "M4 5h16v14H4zM10 9l5 3-5 3z",
  text: "M5 4h14v16H5zM8 9h8M8 12h8M8 15h5",
  pdf: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 16h6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9.5 14.5L12 17l2.5-2.5",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
};

function Icon({ path, className = "" }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** How much of the content is done, as a bar and in words. */
export function ProgressBar({ done, total }) {
  const { t } = useText();
  return (
    <div className="grid gap-2">
      <p>{t.progress(done, total)}</p>
      <progress className="course-progress" value={done} max={total} aria-label={t.progressLabel} />
    </div>
  );
}

/** The items of a section, each with what it is and whether it is done. `current` is the one open. */
export function ItemList({ items, courseId, current }) {
  const { t, language } = useText();
  return (
    <ul>
      {items.map((item) => {
        const kind = materialKind(item);
        const active = item.id === current;
        return (
          <li key={item.id} className="border-t border-slate-700">
            <Link to={itemUrl(courseId, item)} aria-current={active ? "page" : undefined} className="flex items-center gap-3 py-3 hover:underline">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${item.done ? "border-cyan-400 text-cyan-300" : "border-slate-600"}`}>
                {item.done && <><Icon path="M6 12l4 4 8-9" className="h-4 w-4" /><span className="sr-only">{t.done}</span></>}
              </span>
              <Icon path={ICONS[kind]} className="ui-muted" />
              <span className="min-w-0 flex-1">
                <span className={`block break-words ${active ? "font-bold text-cyan-300" : "font-semibold"}`}>{item.title}</span>
                <span className="ui-muted text-sm">{t.kinds[kind]}{item.fileSize ? `, ${formatSize(item.fileSize, language)}` : ""}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
