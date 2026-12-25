import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Field, PageTemplate, Panel, Toast } from "@borgonove/ui";
import NewsQuestion from "../NewsQuestion";
import { studentApi } from "../studentApi";
import { useText, useTitle } from "../text";

/** Sign-up by the student: the e-mail is confirmed first, the rest comes after the login. */
export default function Cadastro() {
  const { t } = useText();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [news, setNews] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(t.signupTitle);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = await studentApi("/cadastro/novo", { name, email, news });
    setBusy(false);
    if (result.ok) navigate("/senha", { state: { sentTo: email.trim() } });
    else setError(result.field === "name" ? t.nameRequired : (t.loginErrors[result.error] ?? t.errorText));
  }

  return (
    <PageTemplate eyebrow={t.studentTitle} title={t.signupTitle} description={t.signupDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={submit} noValidate>
        <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
        <Field label={t.fullName} hint={t.fullNameHint} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={120} />
        <Field label={t.email} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} />
        <NewsQuestion value={news} onChange={setNews} />
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{t.askCode}</Button>
          <Button to="/entrar" variant="secondary">{t.backToLogin}</Button>
        </div>
      </Panel>
    </PageTemplate>
  );
}
