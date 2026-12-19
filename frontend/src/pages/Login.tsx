import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("admin");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setLoading(true);
    try {
      await login(username, senha);
      navigate("/");
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Falha ao conectar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <form onSubmit={handleSubmit} className="panel" style={{ width: 340 }}>
        <h2 style={{ marginTop: 0, color: "var(--accent)" }}>CP7-Clone</h2>
        <p className="muted" style={{ marginTop: -8 }}>Entre com suas credenciais</p>
        <div className="field" style={{ marginBottom: 12 }}>
          <label>Usuário</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        </div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label>Senha</label>
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <div className="error-text">{erro}</div>}
        <button type="submit" disabled={loading} style={{ width: "100%", marginTop: 8 }}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
        <p className="muted" style={{ fontSize: 12, marginTop: 14 }}>
          Seed padrão: admin / admin123
        </p>
      </form>
    </div>
  );
}
