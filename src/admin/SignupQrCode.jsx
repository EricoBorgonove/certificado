import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button, Dialog, Notice } from "@borgonove/ui";

/** Button that opens the QR code of the sign-up page, to show on the screen or to download. */
export default function SignupQrCode({ course, publicUrl, closed }) {
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState("");
  // The hash takes phones straight to the form, below the data of the course.
  const url = `${publicUrl}/inscricao/${course.id}#cadastro`;

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    // Large enough to print; the screen shows it smaller.
    QRCode.toDataURL(url, { width: 1200, margin: 4, errorCorrectionLevel: "M" }).then((data) => {
      if (active) setImage(data);
    });
    return () => {
      active = false;
    };
  }, [open, url]);

  return (
    <>
      <Button onClick={() => setOpen(true)}>QR Code da inscrição</Button>
      {open && (
        <Dialog open title={course.name} onClose={() => setOpen(false)}>
          <div className="grid justify-items-center gap-4 text-center">
            {closed && <Notice tone="error">As inscrições deste curso estão fechadas: quem apontar a câmera agora vai ver esse aviso.</Notice>}
            {image && <img src={image} alt={`QR Code da inscrição no curso ${course.name}`} className="w-full max-w-[min(28rem,60dvh)] rounded-xl" />}
            <p>Aponte a câmera do celular para se inscrever.</p>
            <p className="ui-muted break-all">{url.replace(/^https?:\/\//, "").replace(/#.*/, "")}</p>
            {image && <a className="ui-button ui-button--secondary" href={image} download={`qr-code-inscricao-${course.id}.png`}>Baixar imagem</a>}
          </div>
        </Dialog>
      )}
    </>
  );
}
