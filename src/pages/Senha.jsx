import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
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
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(t.newPasswordTitle);

  async function save(event) {
    event.preventDefault();
    if (password !== repeated) {
      setError(t.passwordMismatch);
      return;
    }
    setBusy(true);
    const result = await studentApi("/senha", { code, password });
    setBusy(false);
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
        <Field label={t.newPassword} hint={t.passwordHint} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
        <Field label={t.repeatPassword} type="password" value={repeated} onChange={(event) => setRepeated(event.target.value)} autoComplete="new-password" />
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{t.savePassword}</Button>
          <Button to={state?.signupPage ?? "/entrar"} variant="secondary">{state?.signupPage ? t.backToEnroll : t.backToLogin}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
