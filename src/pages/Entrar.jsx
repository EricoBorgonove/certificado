import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { useAdminAuth } from "../admin/useAdminAuth";
import { studentApi } from "../studentApi";
import Turnstile from "../Turnstile";
import { useText, useTitle } from "../text";

/** Login of the students. The admin's still works here until the entrance by the site's panel is confirmed. */
export default function Entrar() {
  const { t } = useText();
  const { signIn } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [asking, setAsking] = useState(false);
  // Code of the two-step verification; null until the server asks for it.
  const [code, setCode] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const turnstileRef = useRef(null);
  useTitle(t.studentTitle);
  // Back to the sign-up page of a course, when the login came from there.
  const studentPage = location.state?.studentPage || "/aluno";

  useEffect(() => {
    let active = true;
    studentApi().then((data) => {
      if (active && data.authenticated) navigate(studentPage, { replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate, studentPage]);

  async function enter(event) {
    event.preventDefault();
    setBusy(true);
    const result = await signIn(login, password, await turnstileRef.current.getToken(), code ?? undefined);
    setBusy(false);
    if (result.error === "CODIGO_2FA_NECESSARIO") {
      setCode("");
      setError("");
    } else if (!result.ok) setError(t.loginErrors[result.error] ?? t.errorText);
    else navigate(result.role === "student" ? studentPage : "/admin", { replace: true });
  }

  async function askCode(event) {
    event.preventDefault();
    setBusy(true);
    const result = await studentApi("/senha/pedir", { email: login, turnstileToken: await turnstileRef.current.getToken() });
    setBusy(false);
    setError(result.ok ? "" : (t.loginErrors[result.error] ?? t.errorText));
    if (result.ok) navigate("/senha", { state: { sentTo: login.trim() } });
  }

  function show(asksCode) {
    setAsking(asksCode);
    setCode(null);
    setError("");
  }

  return (
    <PageTemplate eyebrow={t.eyebrow} title={t.studentTitle} description={asking ? t.askDescription : t.loginDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={asking ? askCode : enter} noValidate>
        <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
        {location.state?.passwordSaved && !asking && code === null && <Notice>{t.twoStep.passwordSaved}</Notice>}
        {!asking && code !== null && <Notice>{t.twoStep.loginText}</Notice>}
        <Field
          label={asking ? t.email : t.login}
          value={login}
          onChange={(event) => setLogin(event.target.value)}
          // Not type="email": the admin's user name may not be an e-mail.
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
        />
        {!asking && (
          <Field
            label={t.password}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        )}
        {!asking && code !== null && (
          <Field
            label={t.twoStep.code}
            hint={t.twoStep.loginHint}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            autoFocus
          />
        )}
        <Turnstile ref={turnstileRef} />
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{asking ? t.askCode : t.enter}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => show(!asking)}>{asking ? t.backToLogin : t.firstAccess}</Button>
        </div>
      </Panel>
      {!asking && (
        <p>
          {t.noAccount} <Link className="underline" to="/cadastro">{t.signupTitle}</Link>
        </p>
      )}
    </PageTemplate>
  );
}
