import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { NavDropdown } from "./NavDropdown";

const linkStyle: React.CSSProperties = {
  padding: "14px 14px",
  textDecoration: "none",
  color: "var(--text-dim)",
  fontSize: 14,
  fontWeight: 600,
  display: "inline-block",
};

const activeStyle: React.CSSProperties = { ...linkStyle, color: "var(--text)" };

function Item({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink to={to} style={({ isActive }) => (isActive ? activeStyle : linkStyle)}>
      {children}
    </NavLink>
  );
}

export function Layout() {
  const { usuario, logout } = useAuth();
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    function load() {
      api.get<Array<unknown>>("/confirmacoes").then((r) => setPendentes(r.length)).catch(() => {});
    }
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ minHeight: "100vh" }}>
      <header
        style={{
          background: "var(--bg-panel)",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ fontWeight: 800, color: "var(--accent)", marginRight: 20 }}>
            CP7-Clone
          </span>
          <nav style={{ display: "flex", alignItems: "center" }}>
            <Item to="/">Monitor</Item>

            <NavDropdown
              label="Cadastros"
              items={[
                { to: "/alunos", label: "Alunos" },
                { to: "/turmas", label: "Turmas" },
                { to: "/portadores", label: "Portadores" },
                { to: "/unidades", label: "Unidades" },
                { to: "/portarias", label: "Portarias" },
              ]}
            />

            <NavDropdown
              label="Dispositivos"
              items={[
                { to: "/terminais", label: "Terminais" },
                { to: "/catracas", label: "Catracas" },
              ]}
            />

            <Item to="/simulador">Simulador</Item>
            <Item to="/leitor-fisico">Leitor Físico</Item>

            <Item to="/confirmacoes">
              Confirmações
              {pendentes > 0 && (
                <span
                  style={{
                    marginLeft: 6,
                    background: "var(--yellow)",
                    color: "#1a1a1a",
                    borderRadius: 999,
                    padding: "1px 7px",
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {pendentes}
                </span>
              )}
            </Item>

            <NavDropdown
              label="Integrações"
              items={[{ to: "/config-siga", label: "Config. SIGA" }]}
            />

            {usuario?.perfil === "ADMIN" && (
              <NavDropdown
                label="Sistema"
                items={[
                  { to: "/usuarios", label: "Usuários" },
                  { to: "/auditoria", label: "Auditoria" },
                ]}
              />
            )}
          </nav>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="muted">{usuario?.nome} ({usuario?.perfil})</span>
          <button className="secondary" onClick={logout}>Sair</button>
        </div>
      </header>
      <main style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
        <Outlet />
      </main>
    </div>
  );
}
