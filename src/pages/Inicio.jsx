import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Field, PageTemplate, Panel } from "@borgonove/ui";
import { useText, useTitle } from "../text";

export default function Inicio() {
  const { t } = useText();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  useTitle(t.homeTitle);

  function handleSubmit(event) {
    event.preventDefault();
    const clean = code.trim().replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z0-9]{2,8}-\d{4}-[A-Z0-9]{6}$/.test(clean)) {
      setError(true);
      return;
    }
    navigate(`/c/${clean}`);
  }

  return (
    <PageTemplate eyebrow={t.eyebrow} title={t.homeTitle} description={t.homeDescription}>
      <Panel as="form" className="max-w-xl" onSubmit={handleSubmit} noValidate>
        <Field
          label={t.code}
          hint={t.codeHint}
          error={error ? t.codeInvalid : ""}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError(false);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <Button type="submit">{t.validate}</Button>
      </Panel>
      <Panel title={t.studentTitle} className="max-w-xl">
        <p className="ui-muted">{t.studentInvite}</p>
        <Button to="/aluno" variant="secondary" className="w-fit">{t.studentOpen}</Button>
      </Panel>
    </PageTemplate>
  );
}
