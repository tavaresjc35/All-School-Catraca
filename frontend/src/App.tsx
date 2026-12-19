import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Alunos } from "./pages/Alunos";
import { AlunoDetalhe } from "./pages/AlunoDetalhe";
import { Turmas } from "./pages/Turmas";
import { Portadores } from "./pages/Portadores";
import { Unidades } from "./pages/Unidades";
import { Portarias } from "./pages/Portarias";
import { Terminais } from "./pages/Terminais";
import { Catracas } from "./pages/Catracas";
import { Simulador } from "./pages/Simulador";
import { LeitorFisico } from "./pages/LeitorFisico";
import { Confirmacoes } from "./pages/Confirmacoes";
import { ConfigSigaPage } from "./pages/ConfigSiga";
import { Usuarios } from "./pages/Usuarios";
import { Auditoria } from "./pages/Auditoria";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { usuario } = useAuth();
  return usuario?.perfil === "ADMIN" ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/alunos" element={<Alunos />} />
            <Route path="/alunos/:id" element={<AlunoDetalhe />} />
            <Route path="/turmas" element={<Turmas />} />
            <Route path="/portadores" element={<Portadores />} />
            <Route path="/unidades" element={<Unidades />} />
            <Route path="/portarias" element={<Portarias />} />
            <Route path="/terminais" element={<Terminais />} />
            <Route path="/catracas" element={<Catracas />} />
            <Route path="/simulador" element={<Simulador />} />
            <Route path="/leitor-fisico" element={<LeitorFisico />} />
            <Route path="/confirmacoes" element={<Confirmacoes />} />
            <Route path="/config-siga" element={<ConfigSigaPage />} />
            <Route path="/usuarios" element={<AdminRoute><Usuarios /></AdminRoute>} />
            <Route path="/auditoria" element={<AdminRoute><Auditoria /></AdminRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
