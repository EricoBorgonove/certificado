import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel } from "@borgonove/ui";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** Opened by the link of the e-mail: /senha#token. */
export default function Senha() {
  const { t } = useText();
  const { hash } = useLocation();
  const navigate = useNavigate();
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
    const result = await studentApi("/senha", { token: hash.slice(1), password });
    setBusy(false);
    if (result.ok) navigate("/aluno", { replace: true });
    else setError(t.loginErrors[result.error] ?? t.errorText);
  }

  return (
    <PageTemplate eyebrow={t.studentTitle} title={t.newPasswordTitle} description={t.newPasswordDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={save} noValidate>
        {error && <Notice tone="error">{error}</Notice>}
        <Field label={t.newPassword} hint={t.passwordHint} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
        <Field label={t.repeatPassword} type="password" value={repeated} onChange={(event) => setRepeated(event.target.value)} autoComplete="new-password" />
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{t.savePassword}</Button>
          <Button to="/entrar" variant="secondary">{t.backToLogin}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
