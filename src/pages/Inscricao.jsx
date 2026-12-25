import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Field, Notice, PageTemplate, Panel, Toast } from "@borgonove/ui";
import { formatHours, hasTimes } from "../../shared/schedule";
import ConsentCheckbox from "../ConsentCheckbox";
import NewsQuestion from "../NewsQuestion";
import { studentApi } from "../studentApi";
import Turnstile from "../Turnstile";
import { formatFullDate, useText, useTitle, whatsappUrl } from "../text";

/** Undefined while loading; `course` is null when the sign-up is closed. */
async function loadPage(id) {
  const [course, area] = await Promise.all([
    fetch(`/api/inscricao/${encodeURIComponent(id)}`)
      .then((response) => response.json())
      .catch(() => ({ ok: false })),
    studentApi(),
  ]);
  return {
    failed: !course.ok && course.error !== "INSCRICAO_FECHADA",
    course: course.ok ? course.course : null,
    student: area.authenticated ? area.student : null,
    enrolled: Boolean(area.courses?.some((item) => item.courseId === course.course?.id)),
  };
}

function Details({ course }) {
  const { t, language } = useText();
  const rows = [
    [course.days.length > 1 ? t.days : t.date, <ul key="days" className="grid gap-1">{course.days.map((day) => <li key={day.date} className="first-letter:uppercase">{[formatFullDate(day.date, language), formatHours(day, language)].filter(Boolean).join(", ")}</li>)}</ul>],
    [hasTimes(course.days) ? t.scheduleNote : t.schedule, course.schedule],
    [t.place, course.address],
    [t.price, course.price],
    [t.instructor, course.instructor],
    [t.content, course.content],
    [t.signupNote, course.note],
  ].filter(([, value]) => value);
  return (
    <Panel title={t.aboutCourse}>
      <dl className="grid gap-5">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="ui-muted text-sm">{label}</dt>
            <dd className="mt-1 break-words first-letter:uppercase font-semibold leading-relaxed">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** Public page of a course: the student signs up and enters it as pre-enrolled. */
export default function Inscricao() {
  const { id } = useParams();
  const { t } = useText();
  const navigate = useNavigate();
  const [page, setPage] = useState();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Only in a self-paced course, whose students may never complete the record.
  const [accepted, setAccepted] = useState(false);
  const [news, setNews] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { hash } = useLocation();
  const formRef = useRef(null);
  const turnstileRef = useRef(null);
  const course = page?.course;
  useTitle(course?.name ?? t.enrollTitle);

  useEffect(() => {
    let active = true;
    loadPage(id).then((data) => {
      if (active) setPage(data);
    });
    return () => {
      active = false;
    };
  }, [id]);

  // The QR code opens the page at the form, which only exists after the course is loaded.
  useEffect(() => {
    if (course && hash === "#cadastro") formRef.current?.scrollIntoView();
  }, [course, hash]);

  if (!page) return <PageTemplate><p role="status">{t.loadingArea}</p></PageTemplate>;

  const doubts = (
    <p className="ui-muted">
      {t.doubts} <a className="underline" href={whatsappUrl(course?.name)} target="_blank" rel="noreferrer">WhatsApp (92) 98255-3114</a>.
    </p>
  );

  if (!course) {
    return (
      <PageTemplate eyebrow={t.eyebrow} title={page.failed ? t.errorTitle : t.enrollClosed} description={page.failed ? t.errorText : t.enrollClosedText}>
        {doubts}
      </PageTemplate>
    );
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const result = page.student
      ? await studentApi("/inscricao", { courseId: course.id })
      : await studentApi("/cadastro/novo", { name, email, courseId: course.id, ...(course.selfPaced && { accepted, news }), turnstileToken: await turnstileRef.current.getToken() });
    setBusy(false);
    if (!result.ok) setError(result.field === "name" ? t.nameRequired : (t.loginErrors[result.error] ?? t.signupErrors[result.error] ?? t.errorText));
    else if (page.student) navigate("/aluno");
    else navigate("/senha", { state: { sentTo: email.trim(), signupPage: `/inscricao/${course.id}` } });
  }

  return (
    <PageTemplate eyebrow={t.enrollOpen} title={course.name} description={course.selfPaced ? course.content || t.selfPacedDescription : t.enrollDescription}>
      <div className={course.selfPaced ? "max-w-xl" : "grid items-start gap-8 lg:grid-cols-2"}>
        {!course.selfPaced && <Details course={course} />}
        {/* The margin leaves room for the fixed menu. */}
        <div ref={formRef} className="scroll-mt-28">
          <Panel as="form" title={t.enrollTitle} onSubmit={submit} noValidate>
            <Toast notice={error && { tone: "error", text: error }} onClose={() => setError("")} />
            {page.enrolled && <Notice>{t.alreadyEnrolled}</Notice>}
            {!page.student && (
              <>
                <p className="ui-muted">{course.selfPaced ? t.selfPacedSteps : t.enrollSteps}</p>
                <Field label={t.fullName} hint={course.selfPaced ? undefined : t.fullNameHint} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={120} />
                <Field label={t.email} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} />
                {course.selfPaced && <ConsentCheckbox checked={accepted} onChange={setAccepted} />}
                {course.selfPaced && <NewsQuestion value={news} onChange={setNews} />}
                <Turnstile ref={turnstileRef} />
              </>
            )}
            {page.student && !page.enrolled && <p className="ui-muted">{t.enrollAs(page.student.name, page.student.email)}</p>}
            <div className="ui-actions">
              {page.enrolled ? <Button to="/aluno">{t.openArea}</Button> : <Button type="submit" disabled={busy}>{t.enroll}</Button>}
              {!page.student && <Button to="/entrar" state={{ studentPage: `/inscricao/${course.id}` }} variant="secondary">{t.haveAccount}</Button>}
            </div>
            {doubts}
          </Panel>
        </div>
      </div>
    </PageTemplate>
  );
}
