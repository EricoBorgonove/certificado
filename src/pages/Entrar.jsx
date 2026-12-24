import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel } from "@borgonove/ui";
import { useAdminAuth } from "../admin/useAdminAuth";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** One login: the admin goes to the panel and the student to their area. */
export default function Entrar() {
  const { t } = useText();
  const { signIn, isAuthenticated, isLoading } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [asking, setAsking] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(t.studentTitle);
  const adminPage = location.state?.from?.pathname || "/admin";

  useEffect(() => {
    if (isLoading) return undefined;
    if (isAuthenticated) {
      navigate(adminPage, { replace: true });
      return undefined;
    }
    let active = true;
    studentApi().then((data) => {
      if (active && data.authenticated) navigate("/aluno", { replace: true });
    });
    return () => {
      active = false;
    };
  }, [isLoading, isAuthenticated, navigate, adminPage]);

  async function enter(event) {
    event.preventDefault();
    setBusy(true);
    const result = await signIn(login, password);
    setBusy(false);
    if (!result.ok) setError(t.loginErrors[result.error] ?? t.errorText);
    else if (result.role === "student") navigate("/aluno", { replace: true });
  }

  async function askLink(event) {
    event.preventDefault();
    setBusy(true);
    const result = await studentApi("/senha/pedir", { email: login });
    setBusy(false);
    setError(result.ok ? "" : (t.loginErrors[result.error] ?? t.errorText));
    if (result.ok) setSentTo(login.trim());
  }

  function show(asksLink) {
    setAsking(asksLink);
    setSentTo("");
    setError("");
  }

  return (
    <PageTemplate eyebrow={t.eyebrow} title={t.studentTitle} description={asking ? t.askDescription : t.loginDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={asking ? askLink : enter} noValidate>
        {error && <Notice tone="error">{error}</Notice>}
        {sentTo && <Notice>{t.linkSent(sentTo)}</Notice>}
        {!sentTo && (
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
        )}
        {!asking && (
          <Field
            label={t.password}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        )}
        <div className="ui-actions">
          {!sentTo && <Button type="submit" disabled={busy}>{asking ? t.askLink : t.enter}</Button>}
          <Button variant="secondary" disabled={busy} onClick={() => show(!asking)}>{asking ? t.backToLogin : t.firstAccess}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
