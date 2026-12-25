import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Badge, Button, EmptyState, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import EmailChange from "../EmailChange";
import MaterialList from "../MaterialList";
import NewsQuestion from "../NewsQuestion";
import { formatHours } from "../../shared/schedule";
import ProfileForm from "../ProfileForm";
import { studentApi } from "../studentApi";
import { formatDate, formatPeriod, linkedinUrl, useText, useTitle, whatsappUrl } from "../text";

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

function MaterialsSection({ item }) {
  const { t } = useText();
  return (
    <section>
      <h3 className="mb-2 font-semibold">{t.materials}</h3>
      {item.materials.length === 0 && <p className="ui-muted">{t.noMaterials}</p>}
      <MaterialList materials={item.materials} />
    </section>
  );
}

/** Materials and attendance: only who is enrolled or finished gets here. */
function Classroom({ item }) {
  const { t } = useText();
  // present is null while the day has no roll call.
  const classes = item.days.filter((day) => day.present !== null);
  const present = classes.filter((day) => day.present).length;
  return (
    <div className="grid items-start gap-8 md:grid-cols-2">
      <MaterialsSection item={item} />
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
  const inClass = item.status === "enrolled" || item.status === "finished";
  const read = item.hasText && <Button to={`/aluno/cursos/${item.courseId}`} className="w-fit">{t.openContent}</Button>;
  if (item.selfPaced) {
    return (
      <Panel>
        <Badge tone={inClass ? "success" : "neutral"}>{t.status[item.status]}</Badge>
        <h2 className="text-xl font-bold">{item.course}</h2>
        {read}
        {/* With only the text, there is no need to say that the files are missing. */}
        {inClass && (item.materials.length > 0 || !item.hasText) && <MaterialsSection item={item} />}
      </Panel>
    );
  }
  return (
    <Panel>
      <Badge tone={inClass ? "success" : "neutral"}>{t.status[item.status]}</Badge>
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
      {read}
      {inClass && <Classroom item={item} />}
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
  const [notice, setNotice] = useState(null);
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
    setNotice({ text });
    window.scrollTo(0, 0);
  }

  async function changeNews(news) {
    const { ok } = await studentApi("/novidades", { news }, "PUT");
    if (ok) setArea((current) => ({ ...current, news }));
    setNotice(ok ? { text: news ? t.newsOn : t.newsOff } : { tone: "error", text: t.errorText });
  }

  async function signOut() {
    const { ok } = await studentApi("/sair", {});
    if (ok) setArea({ ok: true, authenticated: false });
    else setNotice({ tone: "error", text: t.errorText });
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

  // Who came only for the materials finds them first; the other details can wait.
  const coursesFirst = !editing && area.courses.length > 0 && area.courses.every((item) => item.selfPaced);
  const profile = (!area.complete || editing) && (
    <Panel title={area.complete ? t.myData : t.completeTitle}>
      {!area.complete && <p className="ui-muted">{t.completeText}</p>}
      <ProfileForm student={area.student} askNews={area.news === null} nameLocked={area.nameLocked} emailHint={editing ? t.emailBelow : undefined} submitLabel={t.saveProfile} onSave={saveProfile} />
      {editing && <Button variant="secondary" className="w-fit" onClick={() => setEditing(false)}>{t.cancel}</Button>}
    </Panel>
  );

  return (
    <PageTemplate
      eyebrow={t.studentTitle}
      title={t.hello(area.student.name.split(" ")[0])}
      description={t.areaDescription}
      actions={
        <>
          {area.complete && !editing && <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>{t.myData}</Button>}
          <Button variant="secondary" onClick={signOut}>{t.signOut}</Button>
        </>
      }
    >
      <Toast notice={notice} onClose={() => setNotice(null)} />
      {/* Who signed up for a course reads about the payment there. */}
      {area.complete && !area.approved && area.courses.length === 0 && <Notice>{t.waitingApproval}</Notice>}
      {!coursesFirst && profile}
      {editing && <EmailChange onChanged={() => finishEditing(t.emailChanged)} />}
      {area.approved && area.courses.length === 0 && <EmptyState title={t.noCourses} description={t.noCoursesText} />}
      {area.courses.map((item) => <CourseCard key={item.id} item={item} />)}
      {coursesFirst && profile}
      {/* While the form of the details is open, the first answer is in it. */}
      {(area.news !== null || !profile) && <Panel><NewsQuestion value={area.news} onChange={changeNews} /></Panel>}
    </PageTemplate>
  );
}
