import { useEffect } from "react";
import { useTranslation } from "react-i18next";

const TEXT = {
  pt: {
    eyebrow: "Borgonove Tech",
    homeTitle: "Certificados",
    homeDescription: "Digite o código impresso no certificado para conferir se ele é verdadeiro e baixar o PDF.",
    code: "Código de validação",
    codeHint: "Fica ao lado do QR Code, como IEC-2027-7K4M9Q.",
    validate: "Validar certificado",
    codeInvalid: "Confira o código: ele tem três partes separadas por hífen.",
    loading: "Consultando o certificado…",
    valid: "Certificado válido",
    issuedTo: "Certificado emitido para",
    course: "Curso",
    date: "Data",
    hours: "Carga horária",
    hour: "hora",
    hoursUnit: "horas",
    content: "Conteúdo",
    instructor: "Instrutor",
    issuedAt: "Emitido em",
    download: "Baixar PDF",
    linkedin: "Adicionar ao LinkedIn",
    copy: "Copiar link",
    copied: "Link copiado",
    yours: "Este certificado é seu?",
    yoursText: "O botão do LinkedIn abre o formulário já preenchido. Confira os dados e salve no seu perfil.",
    another: "Validar outro código",
    revokedTitle: "Certificado cancelado",
    revokedText: "Este código existiu, mas o certificado foi cancelado e não vale mais.",
    notFoundTitle: "Código não encontrado",
    notFoundText: "Nenhum certificado foi emitido com este código. Confira se ele foi digitado como está no documento.",
    tooManyTitle: "Muitas consultas",
    tooManyText: "Aguarde alguns minutos e tente de novo.",
    errorTitle: "Não foi possível consultar",
    errorText: "O serviço não respondeu. Tente de novo em instantes.",
  },
  en: {
    eyebrow: "Borgonove Tech",
    homeTitle: "Certificates",
    homeDescription: "Enter the code printed on the certificate to check that it is genuine and download the PDF.",
    code: "Validation code",
    codeHint: "It is next to the QR code, like IEC-2027-7K4M9Q.",
    validate: "Validate certificate",
    codeInvalid: "Check the code: it has three parts separated by hyphens.",
    loading: "Looking up the certificate…",
    valid: "Valid certificate",
    issuedTo: "Certificate issued to",
    course: "Course",
    date: "Date",
    hours: "Course load",
    hour: "hour",
    hoursUnit: "hours",
    content: "Content",
    instructor: "Instructor",
    issuedAt: "Issued on",
    download: "Download PDF",
    linkedin: "Add to LinkedIn",
    copy: "Copy link",
    copied: "Link copied",
    yours: "Is this your certificate?",
    yoursText: "The LinkedIn button opens the form already filled in. Check the details and save it to your profile.",
    another: "Validate another code",
    revokedTitle: "Certificate revoked",
    revokedText: "This code existed, but the certificate was revoked and is no longer valid.",
    notFoundTitle: "Code not found",
    notFoundText: "No certificate was issued with this code. Check that it was typed as shown on the document.",
    tooManyTitle: "Too many lookups",
    tooManyText: "Wait a few minutes and try again.",
    errorTitle: "Could not look it up",
    errorText: "The service did not answer. Try again in a moment.",
  },
};

export function useText() {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || i18n.language || "pt").startsWith("en") ? "en" : "pt";
  return { t: TEXT[language], language };
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title === "Borgonove Tech" ? title : `${title} | Borgonove Tech`;
  }, [title]);
}

export function formatDate(isoDate, language = "pt") {
  return new Intl.DateTimeFormat(language === "en" ? "en-US" : "pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate.slice(0, 10)}T00:00:00Z`),
  );
}

/** LinkedIn's "add to profile" form, filled in. */
export function linkedinUrl({ course, code, url, issuedAt, linkedinOrganizationId }) {
  const [year, month] = issuedAt.split("-").map(Number);
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: course,
    issueYear: String(year),
    issueMonth: String(month),
    certUrl: url,
    certId: code,
  });
  // The company page's id shows its logo on the profile; the name does not.
  if (linkedinOrganizationId) params.set("organizationId", linkedinOrganizationId);
  else params.set("organizationName", "Borgonove Tech");
  return `https://www.linkedin.com/profile/add?${params}`;
}
