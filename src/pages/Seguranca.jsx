import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Button, Field, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

const PATH = "/duas-etapas";

/** Two-step verification, which each student may turn on. */
export default function Seguranca() {
  const { t } = useText();
  const txt = t.twoStep;
  // The answer of the API: { enabled, recoveryLeft }, null while it loads.
  const [status, setStatus] = useState(null);
  // { secret, qrCode } between the password and the first code.
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(txt.title);

  useEffect(() => {
    let active = true;
    studentApi(PATH).then((data) => {
      if (active) setStatus(data);
    });
    return () => {
      active = false;
    };
  }, []);

  async function send(event, body, onSuccess) {
    event.preventDefault();
    setBusy(true);
    const data = await studentApi(PATH, body);
    setBusy(false);
    setError(data.ok ? "" : (t.emailErrors[data.error] ?? t.loginErrors[data.error] ?? t.errorText));
    if (!data.ok) return;
    setPassword("");
    setCode("");
    onSuccess(data);
  }

  const start = (event) => send(event, { action: "start", password }, setSetup);
  const confirm = (event) =>
    send(event, { action: "confirm", code }, (data) => {
      setSetup(null);
      setRecoveryCodes(data.recoveryCodes);
      setStatus({ ok: true, enabled: true, recoveryLeft: data.recoveryCodes.length });
    });
  const disable = (event) => send(event, { action: "disable", password, code }, setStatus);

  if (status?.error === "NAO_AUTENTICADO") return <Navigate to="/entrar" replace state={{ studentPage: "/aluno/seguranca" }} />;

  const passwordField = <Field label={t.currentPassword} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />;
  const codeField = (label) => <Field label={label} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={20} />;

  return (
    <PageTemplate eyebrow={t.studentTitle} title={txt.title} description={txt.description} actions={<Button to="/aluno" variant="secondary">{t.backToArea}</Button>}>
      <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
      {!status && <p role="status">{t.loadingArea}</p>}
      {status && !status.ok && <p role="alert">{t.errorText}</p>}

      {recoveryCodes && (
        <Panel title={txt.recoveryTitle} className="max-w-xl">
          <p>{txt.saveCodes}</p>
          <ul className="grid gap-2 font-mono sm:grid-cols-2">
            {recoveryCodes.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <Button className="w-fit" onClick={() => setRecoveryCodes(null)}>{txt.saved}</Button>
        </Panel>
      )}

      {status?.ok && !status.enabled && !setup && (
        <Panel as="form" title={txt.offTitle} className="max-w-xl" onSubmit={start} noValidate>
          <p>{txt.offText}</p>
          {passwordField}
          <Button type="submit" className="w-fit" disabled={busy}>{txt.start}</Button>
        </Panel>
      )}

      {setup && (
        <Panel as="form" title={txt.setupTitle} className="max-w-xl" onSubmit={confirm} noValidate>
          <p>{txt.scan}</p>
          <img src={setup.qrCode} alt={txt.qrAlt} width="240" height="240" className="rounded-lg" />
          <p>{txt.manual} <code className="break-all">{setup.secret.match(/.{1,4}/g).join(" ")}</code></p>
          {codeField(txt.newCode)}
          <Button type="submit" className="w-fit" disabled={busy}>{txt.confirm}</Button>
        </Panel>
      )}

      {status?.enabled && !recoveryCodes && (
        <Panel as="form" title={txt.onTitle} className="max-w-xl" onSubmit={disable} noValidate>
          <p>{txt.recoveryLeft(status.recoveryLeft)}</p>
          {passwordField}
          {codeField(txt.code)}
          <Button type="submit" variant="secondary" className="w-fit" disabled={busy}>{txt.disable}</Button>
        </Panel>
      )}
    </PageTemplate>
  );
}
