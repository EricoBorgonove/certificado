import { useId } from "react";
import { useText } from "./text";

/**
 * Whether the student wants news by e-mail. `value` is null until answered:
 * nothing comes marked, because the consent has to be an act of the person.
 */
export default function NewsQuestion({ value, onChange }) {
  const { t } = useText();
  const name = useId();
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 leading-relaxed">{t.newsQuestion}</legend>
      {[[true, t.newsYes], [false, t.newsNo]].map(([answer, label]) => (
        <label key={label} className="flex cursor-pointer items-center gap-3">
          <input type="radio" name={name} className="h-5 w-5 shrink-0" checked={value === answer} onChange={() => onChange(answer)} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
