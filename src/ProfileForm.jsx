import { useState } from "react";
import { Button, Field, Toast } from "@borgonove/ui";
import { formatValue, PROFILE_FIELDS } from "../shared/profile";
import ConsentCheckbox from "./ConsentCheckbox";
import NewsQuestion from "./NewsQuestion";
import NewsSetting from "./NewsSetting";
import { useText } from "./text";

/**
 * Personal data, for the student and for the admin. `onSave(values)` resolves
 * to { ok, error, field }. The admin also edits the e-mail and may leave
 * fields empty; the student agrees to the use of the data the first time.
 * `hideNews`: the page shows the answer about the news somewhere else.
 */
export default function ProfileForm({ student = {}, forAdmin = false, nameLocked = false, hideNews = false, emailHint, submitLabel, onSave }) {
  const { t, language } = useText();
  const [values, setValues] = useState(() => ({
    name: student.name ?? "",
    email: student.email ?? "",
    ...Object.fromEntries(PROFILE_FIELDS.map(({ key, kind }) => [key, formatValue(kind, student[key])])),
  }));
  const [accepted, setAccepted] = useState(Boolean(student.accepted_at));
  // Null until answered here: saving other data keeps the answer.
  const [news, setNews] = useState(null);
  const [failure, setFailure] = useState(null);
  const [saving, setSaving] = useState(false);

  const change = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));
  const message = failure && (t.profileErrors[failure.error] ?? t.errorText);
  const errorOf = (key) => (failure?.field === key ? message : "");
  // An error without a field in this form goes on top.
  const general = failure && !(failure.field in values) ? message : "";

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    const result = await onSave({ ...values, accepted, ...(news !== null && { news }) });
    setSaving(false);
    setFailure(result.ok ? null : result);
    if (!result.ok) form.elements.namedItem(result.field ?? "")?.focus?.();
  }

  // The student types the CPF once; after that only the admin changes it.
  const cpfLocked = !forAdmin && Boolean(student.cpf);
  const hintOf = (key, hint) => (key === "cpf" && !forAdmin ? (cpfLocked ? t.cpfLocked : t.cpfOnce) : hint?.[language]);
  const optional = (label, required) => (required || forAdmin ? label : `${label} ${t.optional}`);

  return (
    <form className="grid gap-5" onSubmit={submit} noValidate>
      <Toast notice={general && { tone: "error", text: general }} onClose={() => setFailure(null)} />
      <Field name="name" label={t.fullName} hint={nameLocked ? t.nameLocked : t.fullNameHint} error={errorOf("name")} value={values.name} onChange={change("name")} disabled={nameLocked} autoComplete="name" maxLength={120} />
      <Field name="email" label={t.email} type="email" hint={forAdmin ? emailHint : (emailHint ?? t.emailLocked)} error={errorOf("email")} value={values.email} onChange={change("email")} disabled={!forAdmin} autoComplete="email" maxLength={254} />
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {PROFILE_FIELDS.map(({ key, label, hint, required, type = "text", inputMode, autoComplete, maxLength }) => (
          <Field
            key={key}
            name={key}
            label={optional(label[language], required)}
            hint={hintOf(key, hint)}
            error={errorOf(key)}
            type={type}
            inputMode={inputMode}
            // The browser would offer the admin's own data.
            autoComplete={forAdmin ? "off" : autoComplete}
            maxLength={maxLength}
            disabled={key === "cpf" && cpfLocked}
            value={values[key]}
            onChange={change(key)}
          />
        ))}
      </div>
      {!forAdmin && !student.accepted_at && <ConsentCheckbox checked={accepted} onChange={setAccepted} />}
      {!forAdmin && !hideNews && (!student.accepted_at && student.news === null
        ? <NewsQuestion value={news} onChange={setNews} />
        : <NewsSetting checked={news ?? Boolean(student.news)} onChange={setNews} />)}
      <Button type="submit" className="w-fit" disabled={saving}>{submitLabel}</Button>
    </form>
  );
}
