import { useEffect } from "react";
import { useTranslation } from "react-i18next";

const TEXT = {
  pt: {
    eyebrow: "Borgonove Tech",
    homeTitle: "Validar certificado",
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
    loginDescription: "Entre com o seu e-mail e a sua senha.",
    askDescription: "Informe o e-mail da sua inscrição. Você recebe um link para criar ou trocar a senha.",
    email: "E-mail",
    login: "E-mail ou usuário",
    password: "Senha",
    enter: "Entrar",
    firstAccess: "Primeiro acesso ou esqueci a senha",
    askLink: "Receber link",
    backToLogin: "Voltar para o login",
    linkSent: (email) => `Se ${email} estiver cadastrado, o link chega em instantes. Confira também o spam.`,
    newPasswordTitle: "Criar senha",
    newPasswordDescription: "Depois de salvar, você já entra na área do aluno.",
    newPassword: "Nova senha",
    passwordHint: "Pelo menos 8 caracteres.",
    repeatPassword: "Repita a senha",
    passwordMismatch: "As senhas não são iguais.",
    savePassword: "Salvar e entrar",
    signOut: "Sair",
    hello: (name) => `Olá, ${name}!`,
    areaDescription: "Aqui ficam os seus cursos e certificados.",
    noCourses: "Você ainda não está em um curso",
    noCoursesText: "Quando a sua matrícula for feita, o curso aparece aqui.",
    open: "Ver certificado",
    status: { pending: "Pré-matriculado", enrolled: "Matriculado", canceled: "Matrícula cancelada", finished: "Finalizado" },
    pendingText: "Sua matrícula será confirmada depois do pagamento.",
    waitingCertificate: "Seu certificado ainda não foi emitido.",
    loadingArea: "Carregando…",
    loginErrors: {
      CREDENCIAIS_OBRIGATORIAS: "Preencha os dois campos.",
      LOGIN_INVALIDO: "E-mail ou senha incorretos.",
      CAMPO_OBRIGATORIO: "Preencha o seu e-mail.",
      EMAIL_INVALIDO: "Confira o e-mail digitado.",
      SENHA_CURTA: "A senha precisa ter pelo menos 8 caracteres.",
      SENHA_LONGA: "A senha é longa demais. Use até 72 caracteres.",
      LINK_INVALIDO: "Este link venceu ou já foi usado. Volte para o login e peça outro.",
      MUITAS_TENTATIVAS: "Muitas tentativas. Aguarde 15 minutos e tente de novo.",
      EMAIL_DESLIGADO: "O envio de e-mails está fora do ar. Tente mais tarde.",
    },
  },
  en: {
    eyebrow: "Borgonove Tech",
    homeTitle: "Validate certificate",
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
    loginDescription: "Sign in with your e-mail and password.",
    askDescription: "Enter the e-mail you enrolled with. You receive a link to create or change your password.",
    email: "E-mail",
    login: "E-mail or username",
    password: "Password",
    enter: "Sign in",
    firstAccess: "First access or forgot my password",
    askLink: "Send me a link",
    backToLogin: "Back to sign in",
    linkSent: (email) => `If ${email} is registered, the link arrives shortly. Check your spam folder too.`,
    newPasswordTitle: "Create password",
    newPasswordDescription: "After saving, you go straight to the student area.",
    newPassword: "New password",
    passwordHint: "At least 8 characters.",
    repeatPassword: "Repeat the password",
    passwordMismatch: "The passwords do not match.",
    savePassword: "Save and sign in",
    signOut: "Sign out",
    hello: (name) => `Hello, ${name}!`,
    areaDescription: "Your courses and certificates are here.",
    noCourses: "You are not in a course yet",
    noCoursesText: "Once you are enrolled, the course appears here.",
    open: "View certificate",
    status: { pending: "Pre-enrolled", enrolled: "Enrolled", canceled: "Enrollment canceled", finished: "Finished" },
    pendingText: "Your enrollment is confirmed after payment.",
    waitingCertificate: "Your certificate has not been issued yet.",
    loadingArea: "Loading…",
    loginErrors: {
      CREDENCIAIS_OBRIGATORIAS: "Fill in both fields.",
      LOGIN_INVALIDO: "Wrong e-mail or password.",
      CAMPO_OBRIGATORIO: "Enter your e-mail.",
      EMAIL_INVALIDO: "Check the e-mail you typed.",
      SENHA_CURTA: "The password needs at least 8 characters.",
      SENHA_LONGA: "The password is too long. Use up to 72 characters.",
      LINK_INVALIDO: "This link has expired or was already used. Go back to sign in and request another.",
      MUITAS_TENTATIVAS: "Too many attempts. Wait 15 minutes and try again.",
      EMAIL_DESLIGADO: "E-mails cannot be sent right now. Try again later.",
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
