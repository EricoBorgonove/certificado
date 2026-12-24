import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Badge, Button, PageTemplate, Panel } from "@borgonove/ui";
import { formatDate, formatPeriod, linkedinUrl, useText, useTitle } from "../text";

function Problem({ title, text }) {
  const { t } = useText();
  useTitle(title);
  return (
    <PageTemplate eyebrow={t.homeTitle} title={title} description={text}>
      <Button to="/" variant="secondary" className="w-fit">{t.another}</Button>
    </PageTemplate>
  );
}

function ValidCertificate({ certificate }) {
  const { t, language } = useText();
  const [copied, setCopied] = useState(false);
  useTitle(t.valid);
  const pdfUrl = `/api/certificados/${certificate.code}/pdf`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(certificate.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const facts = [
    [t.course, certificate.course],
    [t.date, `${formatPeriod(certificate.date, certificate.endDate, language)}, ${certificate.place}`],
    [t.hours, `${certificate.hours} ${certificate.hours === 1 ? t.hour : t.hoursUnit}`],
    certificate.content && [t.content, certificate.content],
    [t.instructor, certificate.instructor],
    [t.issuedAt, formatDate(certificate.issuedAt, language)],
    [t.code, certificate.code],
  ].filter(Boolean);

  return (
    <PageTemplate>
      <div className="mx-auto grid max-w-3xl gap-6">
        <Panel>
          <Badge tone="success">✓ {t.valid}</Badge>
          <header>
            <p className="ui-muted">{t.issuedTo}</p>
            <h1 className="ui-page-title">{certificate.name}</h1>
          </header>
          <dl className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-1 sm:contents">
                <dt className="ui-muted">{label}</dt>
                <dd className="font-semibold leading-relaxed">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="ui-actions">
            <a className="ui-button ui-button--primary" href={pdfUrl}>{t.download}</a>
            <Button variant="secondary" onClick={copyLink}>
              <span aria-live="polite">{copied ? t.copied : t.copy}</span>
            </Button>
          </div>
        </Panel>
        <Panel title={t.yours}>
          <p className="ui-muted">{t.yoursText}</p>
          <a className="ui-button ui-button--secondary w-fit" href={linkedinUrl(certificate)} target="_blank" rel="noreferrer">
            {t.linkedin}
          </a>
        </Panel>
      </div>
    </PageTemplate>
  );
}

export default function Certificado() {
  const { code } = useParams();
  const { t } = useText();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/certificados/${encodeURIComponent(code)}`)
      .then((response) => response.json())
      .catch(() => ({ ok: false }))
      .then((data) => {
        if (active) setResult({ code, data });
      });
    return () => {
      active = false;
    };
  }, [code]);

  if (result?.code !== code) {
    return <PageTemplate><p role="status">{t.loading}</p></PageTemplate>;
  }
  const { data } = result;
  if (data.ok && data.status === "valid") return <ValidCertificate certificate={data} />;
  if (data.ok) return <Problem title={t.revokedTitle} text={t.revokedText} />;
  if (data.error === "NAO_ENCONTRADO") return <Problem title={t.notFoundTitle} text={t.notFoundText} />;
  if (data.error === "MUITAS_TENTATIVAS") return <Problem title={t.tooManyTitle} text={t.tooManyText} />;
  return <Problem title={t.errorTitle} text={t.errorText} />;
}
