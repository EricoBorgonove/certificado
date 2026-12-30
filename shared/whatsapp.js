export const WHATSAPP = "(92) 98255-3114";

/** Opens the conversation with the message written; without a course, it is about the sign-ups. */
export function whatsappUrl(course, { toPay = false, paid = false } = {}) {
  const base = "https://wa.me/5592982553114?text=";
  if (toPay) return `${base}${encodeURIComponent(`Olá! Fiz a pré-matrícula no curso ${course} e quero combinar o pagamento.`)}`;
  if (paid) return `${base}${encodeURIComponent(`Olá! Paguei por Pix o curso ${course}. Segue o comprovante.`)}`;
  const message = course ? `Olá! Tenho uma dúvida sobre o curso ${course}.` : "Olá! Tenho uma dúvida sobre as inscrições.";
  return `${base}${encodeURIComponent(message)}`;
}
