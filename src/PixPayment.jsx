import { useEffect, useId, useState } from "react";
import { Button, Notice, Toast } from "@borgonove/ui";
import { PIX } from "../shared/pix";
import { RECEIPT_ACCEPT, RECEIPT_MAX_BYTES, RECEIPT_MAX_MB } from "../shared/receipt";
import { studentApi } from "./studentApi";
import { formatDate, useText, whatsappUrl } from "./text";

/** How to pay for a course by Pix and send the receipt, or to arrange the card. */
export default function PixPayment({ item, onSent }) {
  const { t, language } = useText();
  const receiptId = useId();
  const [sending, setSending] = useState(false);
  const [image, setImage] = useState("");
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    // Loaded only for who still has to pay.
    import("qrcode")
      .then(({ default: QRCode }) => QRCode.toDataURL(PIX.code, { width: 600, margin: 4, errorCorrectionLevel: "M" }))
      .then((data) => {
        if (active) setImage(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(PIX.code);
      setNotice({ text: t.pix.copied });
    } catch {
      setNotice({ tone: "error", text: t.pix.copyFailed });
    }
  }

  async function sendReceipt(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > RECEIPT_MAX_BYTES) {
      setNotice({ tone: "error", text: t.pix.errors.ARQUIVO_GRANDE });
      return;
    }
    setSending(true);
    setNotice(null);
    const result = await studentApi(`/matriculas/${item.id}/comprovante?nome=${encodeURIComponent(file.name)}`, file, "PUT");
    if (result.ok) await onSent();
    setSending(false);
    setNotice(result.ok ? { text: t.pix.receiptSent } : { tone: "error", text: t.pix.errors[result.error] ?? t.errorText });
  }

  const facts = [[t.price, item.price], [t.pix.receiver, PIX.receiver], [t.pix.key, PIX.key], [t.pix.bank, PIX.bank]];
  return (
    <section>
      <Toast notice={notice} onClose={() => setNotice(null)} />
      <h3 className="mb-2 font-semibold">{t.pix.title}</h3>
      <p>{t.pix.steps}</p>
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
        {image && <img src={image} alt={t.pix.qrCode} className="w-52 shrink-0 self-center rounded-xl" />}
        <div className="grid min-w-0 gap-4">
          <dl className="grid gap-3">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="ui-muted text-sm">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <Button variant="secondary" className="w-fit" onClick={copyCode}>{t.pix.copy}</Button>
        </div>
      </div>
      <h3 className="mb-2 mt-6 font-semibold">{t.pix.receipt}</h3>
      {item.receiptAt && <Notice>{t.pix.receiptWaiting(formatDate(item.receiptAt, language))}</Notice>}
      <div className="ui-actions mt-4">
        <label htmlFor={receiptId} className={`ui-button ui-button--${item.receiptAt ? "secondary" : "primary"} cursor-pointer focus-within:outline focus-within:outline-2`}>
          {sending ? t.pix.sending : item.receiptAt ? t.pix.replaceReceipt : t.pix.attachReceipt}
          <input id={receiptId} type="file" accept={RECEIPT_ACCEPT} className="sr-only" disabled={sending} aria-describedby={`${receiptId}-help`} onChange={sendReceipt} />
        </label>
        <a className="ui-button ui-button--secondary" href={whatsappUrl(item.course, { toPay: true })} target="_blank" rel="noreferrer">{t.pix.card}</a>
      </div>
      <p id={`${receiptId}-help`} className="ui-muted mt-3">{t.pix.receiptHint(RECEIPT_MAX_MB)}</p>
    </section>
  );
}
