import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Badge, Button, EmptyState, Notice, PageTemplate, Panel } from "@borgonove/ui";
import EmailChange from "../EmailChange";
import { formatHours } from "../../shared/schedule";
import ProfileForm from "../ProfileForm";
import { studentApi } from "../studentApi";
import { formatDate, formatPeriod, formatSize, linkedinUrl, useText, useTitle, whatsappUrl } from "../text";

function DayText({ day }) {
  const { language } = useText();
  const hours = formatHours(day, language);
  return (
    <span>
      {formatDate(day.date, language)}
      {hours && <span className="ui-muted block">{hours}</span>}
    </span>
  );
}

/** Materials and attendance: only who is enrolled or finished gets here. */
function Classroom({ item }) {
  const { t, language } = useText();
  // present is null while the day has no roll call.
  const classes = item.days.filter((day) => day.present !== null);
  const present = classes.filter((day) => day.present).length;
  return (
    <div className="grid items-start gap-8 md:grid-cols-2">
      <section>
        <h3 className="mb-2 font-semibold">{t.materials}</h3>
        {item.materials.length === 0 && <p className="ui-muted">{t.noMaterials}</p>}
        <ul className="grid gap-1">
          {item.materials.map((material) => (
            <li key={material.id}>
              <a className="block break-words py-2" href={material.url ?? `/api/aluno/materiais/${material.id}`} target="_blank" rel="noreferrer">
                <span className="underline">{material.title}</span>{" "}
                <span className="ui-muted">({material.url ? t.link : `${material.fileName.split(".").pop().toUpperCase()}, ${formatSize(material.fileSize, language)}`})</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-semibold">{t.attendance}</h3>
        <p className={classes.length === 0 ? "ui-muted" : ""}>{classes.length === 0 ? t.noAttendance : t.attendanceSummary(present, classes.length)}</p>
        <ul className="mt-2">
          {item.days.map((day) => (
            <li key={day.date} className="flex justify-between gap-4 border-t border-slate-700 py-2">
              <DayText day={day} />
              <span className={`whitespace-nowrap ${day.present ? "" : "ui-muted"}`}>{day.present === null ? t.noRollCall : day.present ? t.present : t.absent}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CourseCard({ item }) {
  const { t, language } = useText();
  return (
    <Panel>
      <Badge tone={item.status === "finished" || item.status === "enrolled" ? "success" : "neutral"}>{t.status[item.status]}</Badge>
      <header>
        <h2 className="mb-2 text-xl font-bold">{item.course}</h2>
        <p className="ui-muted">
          {formatPeriod(item.date, item.endDate, language)}, {item.place}. {item.hours} {item.hours === 1 ? t.hour : t.hoursUnit}.
        </p>
        {item.status === "pending" && <p className="mt-2">{t.pendingText} <a className="underline" href={whatsappUrl(item.course, { toPay: true })} target="_blank" rel="noreferrer">WhatsApp (92) 98255-3114</a>.</p>}
      </header>
      {item.status === "pending" && (
        <section>
          <h3 className="mb-2 font-semibold">{t.days}</h3>
          <ul className="grid gap-2">
            {item.days.map((day) => <li key={day.date}><DayText day={day} /></li>)}
          </ul>
        </section>
      )}
      {(item.status === "enrolled" || item.status === "finished") && <Classroom item={item} />}
      {item.status === "finished" && <h3 className="font-semibold">{t.certificate}</h3>}
      {item.status === "finished" && !item.code && <p className="ui-muted">{item.revoked ? t.revokedTitle : t.waitingCertificate}</p>}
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
  const [notice, setNotice] = useState("");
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
    if (result.ok) await finishEditing(t.profileSaved);
    return result;
  }

  async function finishEditing(text) {
    setArea(await studentApi());
    setEditing(false);
    setNotice(text);
    window.scrollTo(0, 0);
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
          {area.complete && !editing && <Button variant="secondary" onClick={() => { setNotice(""); setEditing(true); }}>{t.myData}</Button>}
          <Button variant="secondary" onClick={signOut}>{t.signOut}</Button>
        </>
      }
    >
      {signOutFailed && <Notice tone="error">{t.errorText}</Notice>}
      {notice && <Notice>{notice}</Notice>}
      {/* Who signed up for a course reads about the payment there. */}
      {area.complete && !area.approved && area.courses.length === 0 && <Notice>{t.waitingApproval}</Notice>}
      {(!area.complete || editing) && (
        <Panel title={area.complete ? t.myData : t.completeTitle}>
          {!area.complete && <p className="ui-muted">{t.completeText}</p>}
          <ProfileForm student={area.student} nameLocked={area.nameLocked} emailHint={editing ? t.emailBelow : undefined} submitLabel={t.saveProfile} onSave={saveProfile} />
          {editing && <Button variant="secondary" className="w-fit" onClick={() => setEditing(false)}>{t.cancel}</Button>}
        </Panel>
      )}
      {editing && <EmailChange onChanged={() => finishEditing(t.emailChanged)} />}
      {area.approved && area.courses.length === 0 && <EmptyState title={t.noCourses} description={t.noCoursesText} />}
      {area.courses.map((item) => <CourseCard key={item.id} item={item} />)}
    </PageTemplate>
  );
}
