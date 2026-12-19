import { createContext, useContext, useState, type ReactNode } from "react";
import { getToken, setToken, login as apiLogin } from "../lib/api";

interface Usuario {
  id: number;
  username: string;
  nome: string;
  perfil: string;
}

interface AuthContextValue {
  usuario: Usuario | null;
  isAuthenticated: boolean;
  login: (username: string, senha: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USER_KEY = "cp7clone_usuario";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  });

  async function login(username: string, senha: string) {
    const data = await apiLogin(username, senha);
    setToken(data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
    setUsuario(data.usuario);
  }

  function logout() {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, isAuthenticated: !!getToken(), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
