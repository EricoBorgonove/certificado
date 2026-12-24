import { useState } from "react";
import { Button, Field, Notice, Panel, Toast } from "@borgonove/ui";
import { studentApi } from "./studentApi";
import { useText } from "./text";

/** Change of the login e-mail: the new address and the password, then the code sent there. */
export default function EmailChange({ onChanged }) {
  const { t } = useText();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(path, body, done) {
    setBusy(true);
    const result = await studentApi(path, body);
    setBusy(false);
    setError(result.ok ? "" : (t.emailErrors[result.error] ?? t.loginErrors[result.error] ?? t.errorText));
    if (result.ok) await done();
  }

  function ask(event) {
    event.preventDefault();
    send("/email", { email, password }, () => {
      setSentTo(email.trim());
      setPassword("");
    });
  }

  function confirm(event) {
    event.preventDefault();
    send("/email/confirmar", { code }, onChanged);
  }

  return (
    <Panel as="form" title={t.changeEmail} onSubmit={sentTo ? confirm : ask} noValidate>
      <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
      {sentTo ? (
        <>
          <Notice>{t.codeSent(sentTo)}</Notice>
          <Field label={t.accessCode} hint={t.accessCodeHint} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={20} />
          <div className="ui-actions">
            <Button type="submit" disabled={busy}>{t.confirmEmail}</Button>
            <Button variant="secondary" onClick={() => { setSentTo(""); setCode(""); setError(""); }}>{t.anotherEmail}</Button>
          </div>
        </>
      ) : (
        <>
          <p className="ui-muted">{t.changeEmailText}</p>
          <Field label={t.newEmail} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} />
          <Field label={t.currentPassword} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
          <Button type="submit" variant="secondary" className="w-fit" disabled={busy}>{t.askCode}</Button>
        </>
      )}
    </Panel>
  );
}
