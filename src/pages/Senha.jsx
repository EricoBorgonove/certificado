import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import NewsQuestion from "../NewsQuestion";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** Length of the code without the hyphen. */
const CODE_LENGTH = 8;

/** Code of the e-mail and new password. Who is creating the account also answers about news. The link of the e-mail brings the code: /senha#K7M4-9QTX. */
export default function Senha() {
  const { t } = useText();
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState(() => hash.slice(1));
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [askNews, setAskNews] = useState(false);
  const [news, setNews] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(t.newPasswordTitle);

  // The question depends on whose code it is: who only changes the password is not asked again.
  const typed = code.replace(/[^a-z0-9]/gi, "");
  useEffect(() => {
    if (typed.length !== CODE_LENGTH) return undefined;
    let active = true;
    studentApi("/senha/conferir", { code: typed }).then((result) => {
      if (active) setAskNews(result.askNews === true);
    });
    return () => {
      active = false;
    };
  }, [typed]);

  async function save(event) {
    event.preventDefault();
    if (password !== repeated) {
      setError(t.passwordMismatch);
      return;
    }
    setBusy(true);
    const result = await studentApi("/senha", { code, password, ...(news !== null && { news }) });
    setBusy(false);
    if (result.ok) navigate("/aluno", { replace: true });
    else if (result.error === "NOVIDADES_OBRIGATORIO") setAskNews(true);
    if (!result.ok) setError(t.loginErrors[result.error] ?? t.errorText);
  }

  return (
    <PageTemplate eyebrow={t.studentTitle} title={t.newPasswordTitle} description={t.newPasswordDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={save} noValidate>
        <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
        {state?.sentTo && <Notice>{t.codeSent(state.sentTo)}</Notice>}
        <Field label={t.accessCode} hint={t.accessCodeHint} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={20} />
        <Field label={t.newPassword} hint={t.passwordHint} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
        <Field label={t.repeatPassword} type="password" value={repeated} onChange={(event) => setRepeated(event.target.value)} autoComplete="new-password" />
        {askNews && <NewsQuestion value={news} onChange={setNews} />}
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{t.savePassword}</Button>
          <Button to={state?.signupPage ?? "/entrar"} variant="secondary">{state?.signupPage ? t.backToEnroll : t.backToLogin}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
