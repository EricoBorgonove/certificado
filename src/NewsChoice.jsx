import { useText } from "./text";

/** Optional and never checked beforehand: the consent to receive news is separate from the course. */
export default function NewsChoice({ checked, onChange, disabled }) {
  const { t } = useText();
  return (
    <label className="flex cursor-pointer items-start gap-3 leading-relaxed">
      <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      {t.newsChoice}
    </label>
  );
}
