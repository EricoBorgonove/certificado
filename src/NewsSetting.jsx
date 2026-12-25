import { useText } from "./text";

/** Changes the answer about the news, once it was given. */
export default function NewsSetting({ checked, disabled, onChange }) {
  const { t } = useText();
  return (
    <label className="ui-muted flex cursor-pointer items-start gap-3 leading-relaxed">
      <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      {t.newsSetting}
    </label>
  );
}
