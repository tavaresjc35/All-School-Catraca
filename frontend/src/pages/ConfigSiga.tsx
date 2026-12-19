import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Config {
  urlBase: string | null;
  tokenConfigurado: boolean;
  habilitadoFrequencia: boolean;
  intervaloVarreduraSeg: number;
  retriesMaximos: number;
  intervaloRetryMin: number;
  ajusteFusoHoras: number;
  importAlunos: boolean;
  importFotos: boolean;
  importResponsaveis: boolean;
  importTurmas: boolean;
  importFuncionarios: boolean;
  modoSincronizacao: string;
  intervaloImportacaoMin: number;
  ultimaImportacaoEm: string | null;
  ultimoResultadoImport: string | null;
}

export function ConfigSigaPage() {
  const [config, setConfig] = useState<Config | null>(null);
  const [token, setToken] = useState("");
  const [testeMsg, setTesteMsg] = useState<string | null>(null);
  const [testando, setTestando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  async function load() {
    setConfig(await api.get<Config>("/config-siga"));
  }
  useEffect(() => { load(); }, []);

  async function salvar() {
    if (!config) return;
    setSalvando(true);
    try {
      const payload: Record<string, unknown> = { ...config };
      if (token) payload.tokenBearer = token;
      await api.put("/config-siga", payload);
      setToken("");
      await load();
    } finally {
      setSalvando(false);
    }
  }

  async function testarConexao() {
    setTestando(true);
    setTesteMsg(null);
    try {
      const r = await api.post<{ ok: boolean; mensagem: string }>("/config-siga/testar-conexao");
      setTesteMsg(r.ok ? `✔ ${r.mensagem}` : `✖ ${r.mensagem}`);
    } finally {
      setTestando(false);
    }
  }

  async function importarAgora() {
    setImportando(true);
    setImportMsg(null);
    try {
      const r = await api.post<{ ok: boolean; resumo?: string; mensagem?: string }>("/integracoes/importar");
      setImportMsg(r.ok ? `✔ ${r.resumo}` : `✖ ${r.mensagem}`);
      await load();
    } finally {
      setImportando(false);
    }
  }

  if (!config) return <p className="muted">Carregando...</p>;

  const set = <K extends keyof Config>(key: K, value: Config[K]) => setConfig({ ...config, [key]: value });

  return (
    <div>
      <h2>Configuração — Integração SIGA</h2>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Conexão</h3>
        <div className="form-grid">
          <div className="field">
            <label>URL da API SIGA</label>
            <input value={config.urlBase ?? ""} onChange={(e) => set("urlBase", e.target.value)} />
          </div>
          <div className="field">
            <label>Token SIGA (Bearer) {config.tokenConfigurado && <span className="muted">— já configurado</span>}</label>
            <input type="password" placeholder={config.tokenConfigurado ? "••••••••••••" : "cole o token aqui"} value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
        </div>
        <div className="toolbar">
          <button className="secondary" onClick={testarConexao} disabled={testando}>{testando ? "Testando..." : "Testar Conexão"}</button>
          {testeMsg && <span className="muted">{testeMsg}</span>}
        </div>
      </div>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Serviço: Frequência — envio das passagens ao SIGA</h3>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={config.habilitadoFrequencia} onChange={(e) => set("habilitadoFrequencia", e.target.checked)} />
          Habilitado
        </label>
        <div className="form-grid">
          <div className="field"><label>Intervalo de varredura (s)</label><input type="number" value={config.intervaloVarreduraSeg} onChange={(e) => set("intervaloVarreduraSeg", Number(e.target.value))} /></div>
          <div className="field"><label>Retries máximos</label><input type="number" value={config.retriesMaximos} onChange={(e) => set("retriesMaximos", Number(e.target.value))} /></div>
          <div className="field"><label>Intervalo entre retries (min)</label><input type="number" value={config.intervaloRetryMin} onChange={(e) => set("intervaloRetryMin", Number(e.target.value))} /></div>
          <div className="field"><label>Ajuste de fuso horário (horas)</label><input type="number" value={config.ajusteFusoHoras} onChange={(e) => set("ajusteFusoHoras", Number(e.target.value))} /></div>
        </div>
      </div>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Serviços de Importação — leitura do cadastro do SIGA</h3>
        {[
          ["importAlunos", "Importação de alunos"],
          ["importFotos", "Importação de fotos"],
          ["importResponsaveis", "Importação de responsáveis/portadores"],
          ["importTurmas", "Importação de turmas"],
          ["importFuncionarios", "Importação de funcionários (colaboradores)"],
        ].map(([key, label]) => (
          <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <input
              type="checkbox"
              style={{ width: "auto" }}
              checked={config[key as keyof Config] as boolean}
              onChange={(e) => set(key as keyof Config, e.target.checked as never)}
            />
            {label}
          </label>
        ))}
        <div className="form-grid" style={{ marginTop: 8 }}>
          <div className="field">
            <label>Modo de sincronização</label>
            <select value={config.modoSincronizacao} onChange={(e) => set("modoSincronizacao", e.target.value)}>
              <option value="AUTOMATICO">Automático — o CP7-Clone agenda os ciclos</option>
              <option value="MANUAL">Manual — nada é agendado</option>
            </select>
          </div>
          <div className="field"><label>Intervalo de importação (min)</label><input type="number" value={config.intervaloImportacaoMin} onChange={(e) => set("intervaloImportacaoMin", Number(e.target.value))} /></div>
        </div>

        <div className="toolbar" style={{ marginTop: 16, marginBottom: 0 }}>
          <button className="secondary" onClick={importarAgora} disabled={importando}>
            {importando ? "Importando..." : "Importar agora"}
          </button>
          <span className="muted">
            {config.ultimaImportacaoEm
              ? `Última importação: ${new Date(config.ultimaImportacaoEm).toLocaleString("pt-BR")}`
              : "Nunca importado"}
          </span>
        </div>
        {(importMsg || config.ultimoResultadoImport) && (
          <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
            {importMsg ?? config.ultimoResultadoImport}
          </p>
        )}
      </div>

      <button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar Configurações"}</button>
    </div>
  );
}
