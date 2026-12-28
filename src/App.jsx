import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CookieBanner, Footer, Navbar, ScrollToTop, UiProvider } from "@borgonove/ui";
import Acesso from "./admin/Acesso";
import RequireAdmin from "./admin/RequireAdmin";
import { useAdminAuth } from "./admin/useAdminAuth";
import Aluno from "./pages/Aluno";
import Cadastro from "./pages/Cadastro";
import Certificado from "./pages/Certificado";
import CursoConteudo from "./pages/CursoConteudo";
import Entrar from "./pages/Entrar";
import Inscricao from "./pages/Inscricao";
import Inicio from "./pages/Inicio";
import Seguranca from "./pages/Seguranca";
import Senha from "./pages/Senha";

// The formatted text brings its own library.
const CursoTexto = lazy(() => import("./pages/CursoTexto"));
const AdminConteudo = lazy(() => import("./admin/AdminConteudo"));
const AdminTexto = lazy(() => import("./admin/AdminTexto"));
const AdminAluno = lazy(() => import("./admin/AdminAluno"));
const AdminAlunos = lazy(() => import("./admin/AdminAlunos"));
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
              <Route path="/aluno/seguranca" element={<Seguranca />} />
              <Route path="/aluno/cursos/:id" element={<CursoConteudo />} />
              <Route path="/aluno/cursos/:id/textos/:textId" element={<CursoTexto />} />
              <Route path="/entrar" element={<Entrar />} />
              <Route path="/cadastro" element={<Cadastro />} />
              <Route path="/inscricao/:id" element={<Inscricao />} />
              <Route path="/senha" element={<Senha />} />
              <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/acesso" element={<Acesso />} />
              <Route path="/admin" element={<RequireAdmin><AdminCursos /></RequireAdmin>} />
              <Route path="/admin/alunos" element={<RequireAdmin><AdminAlunos key="approved" approval="approved" /></RequireAdmin>} />
              <Route path="/admin/alunos/aguardando" element={<RequireAdmin><AdminAlunos key="waiting" approval="waiting" /></RequireAdmin>} />
              <Route path="/admin/alunos/:id" element={<RequireAdmin><AdminAluno /></RequireAdmin>} />
              <Route path="/admin/cursos/:id" element={<RequireAdmin><AdminCurso /></RequireAdmin>} />
              <Route path="/admin/cursos/:id/conteudo" element={<RequireAdmin><AdminConteudo /></RequireAdmin>} />
              <Route path="/admin/cursos/:id/conteudo/textos/:textId" element={<RequireAdmin><AdminTexto /></RequireAdmin>} />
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
