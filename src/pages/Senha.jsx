import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Input, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { passwordError } from "../../shared/password";
import PasswordRules from "../PasswordRules";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** Code of the e-mail and new password. The link of the e-mail brings the code: /senha#K7M4-9QTX. */
export default function Senha() {
  const { t } = useText();
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState(() => hash.slice(1));
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [visible, setVisible] = useState(false);
  // The last one only the server could refuse: by the name, the phone and the CPF, or because it leaked.
  const [refusedPassword, setRefusedPassword] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(t.newPasswordTitle);

  async function save(event) {
    event.preventDefault();
    const refused = passwordError(password, { email: state?.sentTo });
    if (refused) {
      setError(t.loginErrors[refused]);
      return;
    }
    if (password !== repeated) {
      setError(t.passwordMismatch);
      return;
    }
    setBusy(true);
    const result = await studentApi("/senha", { code, password });
    setBusy(false);
    if (["SENHA_FRACA", "SENHA_VAZADA"].includes(result.error)) setRefusedPassword(password);
    // With the two-step verification on, the login still asks for the code of the app.
    if (result.ok) navigate(result.signedIn ? "/aluno" : "/entrar", { replace: true, state: result.signedIn ? null : { passwordSaved: true } });
    else setError(t.loginErrors[result.error] ?? t.errorText);
  }

  return (
    <PageTemplate eyebrow={t.studentTitle} title={t.newPasswordTitle} description={t.newPasswordDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={save} noValidate>
        <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
        {state?.sentTo && <Notice>{t.codeSent(state.sentTo)}</Notice>}
        <Field label={t.accessCode} hint={t.accessCodeHint} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={20} />
        <div className="ui-field">
          <label htmlFor="new-password">{t.newPassword}</label>
          <Input id="new-password" type={visible ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" autoCapitalize="none" spellCheck={false} aria-describedby="password-rules" />
          <PasswordRules id="password-rules" password={password} email={state?.sentTo} refused={password === refusedPassword} />
        </div>
        <Field label={t.repeatPassword} type={visible ? "text" : "password"} value={repeated} onChange={(event) => setRepeated(event.target.value)} autoComplete="new-password" autoCapitalize="none" spellCheck={false} />
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-5 w-5 shrink-0" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
          {t.showPassword}
        </label>
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{t.savePassword}</Button>
          <Button to={state?.signupPage ?? "/entrar"} variant="secondary">{state?.signupPage ? t.backToEnroll : t.backToLogin}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
