import { useId } from "react";
import { AppLink } from "@borgonove/ui";
import { useText } from "./text";

/** The authorization to use the student's data. */
export default function ConsentCheckbox({ checked, onChange }) {
  const { t } = useText();
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} name="accepted" type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <label htmlFor={id} className="leading-relaxed">
        {t.consent}{" "}
        <AppLink to="/aviso-de-privacidade" target="_blank" rel="noreferrer" className="underline">{t.privacyNotice}</AppLink>.
      </label>
    </div>
  );
}
