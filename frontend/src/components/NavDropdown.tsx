import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

export interface NavDropdownItem {
  to: string;
  label: React.ReactNode;
}

const triggerStyle: React.CSSProperties = {
  padding: "14px 14px",
  background: "none",
  border: "none",
  color: "var(--text-dim)",
  fontSize: 14,
  fontWeight: 600,
  fontFamily: "inherit",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
};

const activeTriggerStyle: React.CSSProperties = { ...triggerStyle, color: "var(--text)" };

const itemLinkStyle: React.CSSProperties = {
  display: "block",
  padding: "9px 16px",
  textDecoration: "none",
  color: "var(--text)",
  fontSize: 14,
  whiteSpace: "nowrap",
};

export function NavDropdown({ label, items }: { label: string; items: NavDropdownItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const algumFilhoAtivo = items.some(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div style={{ position: "relative", display: "inline-block" }} ref={ref}>
      <button
        type="button"
        style={algumFilhoAtivo ? activeTriggerStyle : triggerStyle}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <span style={{ fontSize: 10, marginTop: 1 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            background: "var(--bg-panel-alt)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: "6px 0",
            minWidth: 190,
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            zIndex: 50,
          }}
        >
          {items.map((item) => {
            const ativo = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                style={{ ...itemLinkStyle, background: ativo ? "var(--bg-panel)" : "transparent" }}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
