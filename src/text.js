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
    studentTitle: "Área do aluno",
    studentInvite: "Fez um curso com a gente? Entre com o seu e-mail para ver seus cursos e baixar seus certificados.",
    studentOpen: "Entrar na área do aluno",
    studentLogin: "Entre com o e-mail da sua inscrição. Você recebe um código, sem precisar de senha.",
    email: "E-mail",
    sendCode: "Receber código",
    codeSent: (email) => `Se ${email} estiver inscrito em um curso, o código chega em instantes. Confira também o spam.`,
    accessCode: "Código de 6 dígitos",
    accessCodeHint: "Vale por 10 minutos.",
    enter: "Entrar",
    changeEmail: "Usar outro e-mail ou pedir novo código",
    signOut: "Sair",
    signedInAs: (email) => `Você entrou como ${email}.`,
    noCourses: "Nenhum curso com este e-mail",
    noCoursesText: "Se você fez um curso com a gente, peça para conferir o e-mail da sua inscrição.",
    open: "Ver certificado",
    studentName: "Nome no certificado",
    status: { valid: "Certificado emitido", upcoming: "Inscrito", pending: "Certificado ainda não emitido", revoked: "Certificado cancelado" },
    loadingArea: "Carregando…",
    studentErrors: {
      CAMPO_OBRIGATORIO: "Preencha o seu e-mail.",
      EMAIL_INVALIDO: "Confira o e-mail digitado.",
      CODIGO_INVALIDO: "Código incorreto ou vencido. Confira ou peça um novo.",
      MUITAS_TENTATIVAS: "Muitas tentativas. Aguarde 15 minutos e tente de novo.",
      EMAIL_DESLIGADO: "O envio de códigos está fora do ar. Tente mais tarde.",
    },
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
    studentTitle: "Student area",
    studentInvite: "Took a course with us? Sign in with your e-mail to see your courses and download your certificates.",
    studentOpen: "Enter the student area",
    studentLogin: "Sign in with the e-mail you enrolled with. You receive a code, no password needed.",
    email: "E-mail",
    sendCode: "Send me a code",
    codeSent: (email) => `If ${email} is enrolled in a course, the code arrives shortly. Check your spam folder too.`,
    accessCode: "6-digit code",
    accessCodeHint: "Valid for 10 minutes.",
    enter: "Sign in",
    changeEmail: "Use another e-mail or request a new code",
    signOut: "Sign out",
    signedInAs: (email) => `You are signed in as ${email}.`,
    noCourses: "No courses with this e-mail",
    noCoursesText: "If you took a course with us, ask us to check the e-mail you enrolled with.",
    open: "View certificate",
    studentName: "Name on the certificate",
    status: { valid: "Certificate issued", upcoming: "Enrolled", pending: "Certificate not issued yet", revoked: "Certificate revoked" },
    loadingArea: "Loading…",
    studentErrors: {
      CAMPO_OBRIGATORIO: "Enter your e-mail.",
      EMAIL_INVALIDO: "Check the e-mail you typed.",
      CODIGO_INVALIDO: "Wrong or expired code. Check it or request a new one.",
      MUITAS_TENTATIVAS: "Too many attempts. Wait 15 minutes and try again.",
      EMAIL_DESLIGADO: "Codes cannot be sent right now. Try again later.",
    },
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
