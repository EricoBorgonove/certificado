import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CookieBanner, Footer, Navbar, ScrollToTop, UiProvider } from "@borgonove/ui";
import RequireAdmin from "./admin/RequireAdmin";
import { useAdminAuth } from "./admin/useAdminAuth";
import Aluno from "./pages/Aluno";
import Certificado from "./pages/Certificado";
import Inicio from "./pages/Inicio";

const AdminLogin = lazy(() => import("./admin/AdminLogin"));
const AdminCursos = lazy(() => import("./admin/AdminCursos"));
const AdminCurso = lazy(() => import("./admin/AdminCurso"));

// Another address for the site, in development.
const ORIGINS = import.meta.env.VITE_SITE_URL ? { site: import.meta.env.VITE_SITE_URL } : undefined;

// Same shell as the site (src/layout/MainLayout.jsx).
export default function App() {
  const { isAuthenticated } = useAdminAuth();
  return (
    <UiProvider app="certificados" origins={ORIGINS} adminActive={isAuthenticated}>
    <BrowserRouter>
      <ScrollToTop />
      <div className="app-shell bg-slate-950 text-white overflow-x-hidden glow min-h-screen">
        <Navbar />
        <main className="pt-28">
          <Suspense fallback={<p className="mx-auto max-w-5xl px-6 py-24" role="status">Carregando… / Loading…</p>}>
            <Routes>
              <Route path="/" element={<Inicio />} />
              <Route path="/c/:code" element={<Certificado />} />
              <Route path="/aluno" element={<Aluno />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<RequireAdmin><AdminCursos /></RequireAdmin>} />
              <Route path="/admin/cursos/:id" element={<RequireAdmin><AdminCurso /></RequireAdmin>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <CookieBanner />
        <Footer />
      </div>
    </BrowserRouter>
    </UiProvider>
  );
}
