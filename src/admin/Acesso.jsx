import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Notice, PageTemplate, useUi } from "@borgonove/ui";
import { useText } from "../text";
import { takeReturnPage } from "./returnPage";
import { useAdminAuth } from "./useAdminAuth";

/** Where the site's panel opens this one: exchanges the ticket after "#" for a session. */
export default function Acesso() {
  const { t } = useText();
  const { origins } = useUi();
  const { isLoading, signInWithTicket } = useAdminAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  // The ticket works once.
  const used = useRef(false);

  useEffect(() => {
    // The check of the current session must not finish after the login.
    if (isLoading || used.current) return;
    used.current = true;
    const ticket = window.location.hash.slice(1);
    window.history.replaceState(window.history.state, "", window.location.pathname);
    signInWithTicket(ticket).then((ok) => {
      if (ok) navigate(takeReturnPage(), { replace: true });
      else setFailed(true);
    });
  }, [isLoading, signInWithTicket, navigate]);

  return (
    <PageTemplate eyebrow={t.eyebrow} title={t.accessTitle}>
      {failed ? (
        <>
          <Notice tone="error">{t.accessFailed}</Notice>
          <a className="ui-button ui-button--primary w-fit" href={`${origins.site}/admin`}>{t.accessBack}</a>
        </>
      ) : (
        <p role="status">{t.accessOpening}</p>
      )}
    </PageTemplate>
  );
}
