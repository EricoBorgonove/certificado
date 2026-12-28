import { useEffect } from "react";
import { PageTemplate, Panel, useUi } from "@borgonove/ui";
import { useLocation } from "react-router-dom";
import { useText } from "../text";
import { saveReturnPage } from "./returnPage";
import { useAdminAuth } from "./useAdminAuth";

/** Without a session, goes to the site's panel, the only entrance of the admin. */
export default function RequireAdmin({ children }) {
  const { t } = useText();
  const { origins } = useUi();
  const { isAuthenticated, isLoading } = useAdminAuth();
  const { pathname } = useLocation();
  const leaving = !isLoading && !isAuthenticated;

  useEffect(() => {
    if (!leaving) return;
    saveReturnPage(pathname);
    window.location.replace(`${origins.site}/admin`);
  }, [leaving, pathname, origins.site]);

  if (isAuthenticated) return children;
  return (
    <PageTemplate className="flex items-center justify-center">
      <Panel as="div" layout="plain" className="text-sm text-slate-300">{t.accessOpening}</Panel>
    </PageTemplate>
  );
}
