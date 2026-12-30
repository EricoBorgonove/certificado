import { useEffect, useState } from "react";
import { Button, Toast } from "@borgonove/ui";
import { PIX } from "../shared/pix";
import { useText, whatsappUrl } from "./text";

/** How to pay for a course by Pix, or to arrange the card. */
export default function PixPayment({ course, price }) {
  const { t } = useText();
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

  const facts = [[t.price, price], [t.pix.receiver, PIX.receiver], [t.pix.key, PIX.key], [t.pix.bank, PIX.bank]];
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
          <Button className="w-fit" onClick={copyCode}>{t.pix.copy}</Button>
        </div>
      </div>
      <div className="ui-actions mt-6">
        <a className="ui-button ui-button--secondary" href={whatsappUrl(course, { paid: true })} target="_blank" rel="noreferrer">{t.pix.sendReceipt}</a>
        <a className="ui-button ui-button--secondary" href={whatsappUrl(course, { toPay: true })} target="_blank" rel="noreferrer">{t.pix.card}</a>
      </div>
    </section>
  );
}
