import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Badge, Button, EmptyState, Notice, PageTemplate, Panel } from "@borgonove/ui";
import ProfileForm from "../ProfileForm";
import { studentApi } from "../studentApi";
import { formatDate, linkedinUrl, useText, useTitle } from "../text";

function CourseCard({ item }) {
  const { t, language } = useText();
  return (
    <Panel>
      <Badge tone={item.status === "finished" || item.status === "enrolled" ? "success" : "neutral"}>{t.status[item.status]}</Badge>
      <header>
        <h2 className="mb-2 text-xl font-bold">{item.course}</h2>
        <p className="ui-muted">
          {formatDate(item.date, language)}, {item.place}. {item.hours} {item.hours === 1 ? t.hour : t.hoursUnit}.
        </p>
        {item.status === "pending" && <p className="mt-2">{t.pendingText}</p>}
        {item.status === "finished" && !item.code && <p className="mt-2">{item.revoked ? t.revokedTitle : t.waitingCertificate}</p>}
      </header>
      {item.code && (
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
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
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

  async function saveProfile(values) {
    const result = await studentApi("/cadastro", values, "PUT");
    if (result.ok) {
      setArea(await studentApi());
      setEditing(false);
      setSaved(true);
      window.scrollTo(0, 0);
    }
    return result;
  }

  async function signOut() {
    const { ok } = await studentApi("/sair", {});
    if (ok) setArea({ ok: true, authenticated: false });
    else setSignOutFailed(true);
  }

  if (!area) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;
  if (!area.ok) {
    return (
      <PageTemplate title={t.studentTitle}>
        <Notice tone="error">{t.errorText}</Notice>
      </PageTemplate>
    );
  }
  if (!area.authenticated) return <Navigate to="/entrar" replace />;

  return (
    <PageTemplate
      eyebrow={t.studentTitle}
      title={t.hello(area.student.name.split(" ")[0])}
      description={t.areaDescription}
      actions={
        <>
          {area.complete && !editing && <Button variant="secondary" onClick={() => { setSaved(false); setEditing(true); }}>{t.myData}</Button>}
          <Button variant="secondary" onClick={signOut}>{t.signOut}</Button>
        </>
      }
    >
      {signOutFailed && <Notice tone="error">{t.errorText}</Notice>}
      {saved && <Notice>{t.profileSaved}</Notice>}
      {area.complete && !area.approved && <Notice>{t.waitingApproval}</Notice>}
      {(!area.complete || editing) && (
        <Panel title={area.complete ? t.myData : t.completeTitle}>
          {!area.complete && <p className="ui-muted">{t.completeText}</p>}
          <ProfileForm student={area.student} nameLocked={area.nameLocked} submitLabel={t.saveProfile} onSave={saveProfile} />
          {editing && <Button variant="secondary" className="w-fit" onClick={() => setEditing(false)}>{t.cancel}</Button>}
        </Panel>
      )}
      {area.approved && area.courses.length === 0 && <EmptyState title={t.noCourses} description={t.noCoursesText} />}
      {area.courses.map((item) => <CourseCard key={item.id} item={item} />)}
    </PageTemplate>
  );
}
