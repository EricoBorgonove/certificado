import { checkPassword } from "../shared/password";
import { useText } from "./text";

/** The rules of the new password, each one marked as soon as it is met. `refused`: the server found it easy or leaked. */
export default function PasswordRules({ id, password, email, refused }) {
  const { t } = useText();
  const checked = checkPassword(password, { email });
  const met = { ...checked, strong: checked.strong && !refused };
  return (
    <div id={id} className="ui-muted grid gap-1 text-sm">
      <ul className="grid gap-1">
        {Object.entries(t.passwordRules).map(([rule, label]) => (
          <li key={rule} className="flex items-start gap-2">
            <span aria-hidden="true" className="w-4 shrink-0 text-center font-semibold">{met[rule] ? "✓" : "○"}</span>
            <span>{label}<span className="sr-only">: {met[rule] ? t.ruleMet : t.ruleMissing}</span></span>
          </li>
        ))}
      </ul>
      <p>{t.passwordTip}</p>
    </div>
  );
}
