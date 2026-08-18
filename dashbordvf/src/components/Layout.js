import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun, Menu, X, Radio, Lock } from "lucide-react";
import { MODULES, SOURCES } from "../modules";
import { useAuth } from "../context/AuthContext";
import { useBiAuth } from "../context/BiAuthContext";
import { useTheme } from "../context/ThemeContext";

function useSourceSession(source) {
  const dinngdonng = useAuth();
  const bi = useBiAuth();
  return source === "bi" ? bi : dinngdonng;
}

function NavGroup({ source, items, onNavigate }) {
  const session = useSourceSession(source);
  const navigate = useNavigate();

  return (
    <div className="space-y-1">
      <p className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted flex items-center gap-1.5">
        {SOURCES[source].groupLabel}
        {!session.isAuthenticated && <Lock size={11} />}
      </p>
      {items.map((m) =>
        session.isAuthenticated ? (
          <NavLink
            key={m.id}
            to={m.path}
            end={m.path === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-plane dark:bg-plane-dark text-ink-primary dark:text-ink-primary-dark"
                  : "text-ink-secondary dark:text-ink-secondary-dark hover:bg-plane dark:hover:bg-plane-dark"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <m.icon size={18} color={isActive ? m.accent : undefined} />
                {m.label}
              </>
            )}
          </NavLink>
        ) : (
          <button
            key={m.id}
            onClick={() => {
              onNavigate();
              navigate("/login");
            }}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-plane dark:hover:bg-plane-dark transition-colors"
            title={`Connexion requise (${SOURCES[source].label})`}
          >
            <m.icon size={18} />
            {m.label}
          </button>
        )
      )}
    </div>
  );
}

function SessionChip({ source }) {
  const session = useSourceSession(source);
  const navigate = useNavigate();
  const { label } = SOURCES[source];

  if (!session.isAuthenticated) {
    return (
      <button
        onClick={() => navigate("/login")}
        className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-hairline dark:border-hairline-dark px-2.5 py-1 text-xs text-ink-muted hover:bg-plane dark:hover:bg-plane-dark transition-colors"
      >
        <Lock size={11} /> {label}
      </button>
    );
  }

  const user = session.user;
  const name =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    [user?.prenom, user?.nom].filter(Boolean).join(" ") ||
    user?.email ||
    label;

  return (
    <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-plane dark:bg-plane-dark px-2.5 py-1 text-xs">
      <span className="h-1.5 w-1.5 rounded-full bg-[#0ca30c]" />
      <span className="font-medium">{name}</span>
      <button
        onClick={async () => session.logout()}
        className="text-ink-muted hover:text-ink-primary dark:hover:text-ink-primary-dark"
        title={`Deconnexion ${label}`}
        aria-label={`Deconnexion ${label}`}
      >
        <LogOut size={12} />
      </button>
    </div>
  );
}

export default function Layout({ children }) {
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dinngdonngModules = MODULES.filter((m) => m.source === "dinngdonng");
  const biModules = MODULES.filter((m) => m.source === "bi");

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 shrink-0 border-r border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark transform transition-transform lg:translate-x-0 lg:static overflow-y-auto ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-hairline dark:border-hairline-dark">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#2a78d6] flex items-center justify-center">
              <Radio size={16} color="#fff" />
            </div>
            <span className="font-semibold tracking-tight">DinngDonng</span>
          </div>
          <button className="lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu">
            <X size={20} />
          </button>
        </div>

        <nav className="p-3 pb-6">
          <NavGroup source="dinngdonng" items={dinngdonngModules} onNavigate={() => setMobileOpen(false)} />
          <NavGroup source="bi" items={biModules} onNavigate={() => setMobileOpen(false)} />
        </nav>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 border-b border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark flex items-center justify-between px-4 lg:px-6 sticky top-0 z-10">
          <button className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu">
            <Menu size={22} />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <SessionChip source="dinngdonng" />
            <SessionChip source="bi" />
            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 hover:bg-plane dark:hover:bg-plane-dark transition-colors"
              aria-label="Changer de theme"
              title="Changer de theme"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
