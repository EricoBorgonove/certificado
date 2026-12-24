import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { setupI18n } from "@borgonove/ui";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import "./index.css";
import "@borgonove/ui/styles.css";
import { AdminAuthProvider } from "./admin/AdminAuthProvider.jsx";
import App from "./App.jsx";

setupI18n();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AdminAuthProvider>
      <App />
    </AdminAuthProvider>
  </StrictMode>,
);
