import { useEffect, useState } from "react";
import { Badge, Button, EmptyState, Field, Notice, PageTemplate, Panel } from "@borgonove/ui";
import { formatDate, linkedinUrl, useText, useTitle } from "../text";

/** Calls the student API. Never throws: without an answer, `ok` is false. */
async function studentApi(path = "", body) {
  try {
    const response = await fetch(`/api/aluno${path}`, {
      credentials: "same-origin",
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    return await response.json();
  } catch {
    return { ok: false };
  }
}

function Login({ onEnter }) {
  const { t } = useText();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = sent ? await studentApi("/entrar", { email, code }) : await studentApi("/codigo", { email });
    setBusy(false);
    setError(result.ok ? "" : (t.studentErrors[result.error] ?? t.errorText));
    if (!result.ok) return;
    if (sent) onEnter();
    else setSent(true);
  }

  function restart() {
    setSent(false);
    setCode("");
    setError("");
  }

  return (
    <PageTemplate eyebrow={t.eyebrow} title={t.studentTitle} description={t.studentLogin}>
      <Panel as="form" className="max-w-xl" onSubmit={submit} noValidate>
        {sent ? (
          <>
            <Notice>{t.codeSent(email.trim())}</Notice>
            <Field
              key="code"
              label={t.accessCode}
              hint={t.accessCodeHint}
              error={error}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={12}
              autoFocus
            />
          </>
        ) : (
          <Field
            key="email"
            label={t.email}
            type="email"
            error={error}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            maxLength={254}
          />
        )}
        <div className="ui-actions">
          <Button type="submit" disabled={busy}>{sent ? t.enter : t.sendCode}</Button>
          {sent && <Button variant="secondary" disabled={busy} onClick={restart}>{t.changeEmail}</Button>}
        </div>
      </Panel>
    </PageTemplate>
  );
}

function CourseCard({ item }) {
  const { t, language } = useText();
  return (
    <Panel>
      <Badge tone={item.status === "valid" ? "success" : "neutral"}>{t.status[item.status]}</Badge>
      <header>
        <h2 className="mb-2 text-xl font-bold">{item.course}</h2>
        <p className="ui-muted">
          {formatDate(item.date, language)}, {item.place}. {item.hours} {item.hours === 1 ? t.hour : t.hoursUnit}.
        </p>
        <p className="ui-muted">{t.studentName}: {item.name}</p>
      </header>
      {item.status === "valid" && (
        <div className="ui-actions">
          <a className="ui-button ui-button--primary" href={`/api/certificados/${item.code}/pdf`}>{t.download}</a>
          <Button to={`/c/${item.code}`} variant="secondary">{t.open}</Button>
          <a className="ui-button ui-button--secondary" href={linkedinUrl(item)} target="_blank" rel="noreferrer">{t.linkedin}</a>
        </div>
      )}
    </Panel>
  );
}

export default function Aluno() {
  const { t } = useText();
  const [area, setArea] = useState(null);
  useTitle(t.studentTitle);

  useEffect(() => {
    let active = true;
    studentApi().then((data) => {
      if (active) setArea(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = async () => setArea(await studentApi());

  async function signOut() {
    const { ok } = await studentApi("/sair", {});
    if (ok) setArea({ ok: true, authenticated: false });
  }

  if (!area) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (!area.ok) {
    return (
      <PageTemplate title={t.studentTitle}>
        <Notice tone="error">{t.errorText}</Notice>
      </PageTemplate>
    );
  }
  if (!area.authenticated) return <Login onEnter={reload} />;

  return (
    <PageTemplate
      eyebrow={t.eyebrow}
      title={t.studentTitle}
      description={t.signedInAs(area.email)}
      actions={<Button variant="secondary" onClick={signOut}>{t.signOut}</Button>}
    >
      {area.courses.length === 0 && <EmptyState title={t.noCourses} description={t.noCoursesText} />}
      {area.courses.map((item) => <CourseCard key={item.id} item={item} />)}
    </PageTemplate>
  );
}
