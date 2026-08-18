import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, Loader2, Lock, LogOut, Mail, Radio, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBiAuth } from "../context/BiAuthContext";

const LANDING = { dinngdonng: "/", bi: "/analytiques/ventes-commandes" };

function LoginPanel({ source, icon: Icon, title, subtitle, identifierLabel, identifierPlaceholder }) {
  const dinngdonng = useAuth();
  const bi = useBiAuth();
  const session = source === "bi" ? bi : dinngdonng;
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await session.login(identifier.trim(), password);
      const from = location.state?.from?.pathname;
      const need = location.state?.need;
      navigate(need === source && from ? from : LANDING[source], { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.response?.data?.non_field_errors?.[0] ||
        "Identifiants incorrects ou serveur injoignable.";
      setError(typeof msg === "string" ? msg : "Identifiants incorrects ou serveur injoignable.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="flex flex-col items-center mb-5">
        <div className="h-11 w-11 rounded-xl bg-[#2a78d6] flex items-center justify-center mb-3">
          <Icon size={22} color="#fff" />
        </div>
        <h2 className="text-base font-semibold text-center">{title}</h2>
        <p className="text-xs text-ink-secondary dark:text-ink-secondary-dark mt-1 text-center">{subtitle}</p>
      </div>

      {session.isAuthenticated ? (
        <div className="rounded-xl border border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark p-6 text-center space-y-3">
          <CheckCircle2 size={28} className="mx-auto text-[#0ca30c]" />
          <p className="text-sm">
            Deja connecte
            {session.user?.email ? (
              <>
                {" "}
                en tant que <span className="font-medium">{session.user.email}</span>
              </>
            ) : null}
            .
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => navigate(LANDING[source])}
              className="rounded-lg bg-[#2a78d6] text-white text-sm font-medium px-3 py-1.5 hover:bg-[#1c5cab] transition-colors"
            >
              Continuer
            </button>
            <button
              onClick={() => session.logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline dark:border-hairline-dark text-sm px-3 py-1.5 hover:bg-plane dark:hover:bg-plane-dark transition-colors"
            >
              <LogOut size={14} /> Deconnexion
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark p-6 space-y-4"
        >
          <div>
            <label className="text-xs font-medium text-ink-secondary dark:text-ink-secondary-dark">
              {identifierLabel}
            </label>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-hairline dark:border-hairline-dark px-3 py-2 focus-within:ring-2 focus-within:ring-[#2a78d6]">
              <Mail size={16} className="text-ink-muted shrink-0" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={identifierPlaceholder}
                className="w-full bg-transparent outline-none text-sm"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-ink-secondary dark:text-ink-secondary-dark">
              Mot de passe
            </label>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-hairline dark:border-hairline-dark px-3 py-2 focus-within:ring-2 focus-within:ring-[#2a78d6]">
              <Lock size={16} className="text-ink-muted shrink-0" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="********"
                className="w-full bg-transparent outline-none text-sm"
                autoComplete="current-password"
              />
            </div>
          </div>

          {error && <p className="text-sm text-[#d03b3b] bg-[#d03b3b]/10 rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2a78d6] text-white text-sm font-medium py-2.5 hover:bg-[#1c5cab] transition-colors disabled:opacity-60"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Se connecter
          </button>
        </form>
      )}
    </div>
  );
}

export default function Login() {
  return (
    <div className="min-h-screen bg-plane dark:bg-plane-dark px-4 py-10 flex flex-col items-center">
      <div className="text-center mb-8">
        <h1 className="text-lg font-semibold">Dashboard DinngDonng</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Deux sources de donnees independantes — connecte-toi sur l'une, l'autre, ou les deux.
        </p>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-6 md:divide-x md:divide-hairline dark:md:divide-hairline-dark">
        <LoginPanel
          source="dinngdonng"
          icon={Radio}
          title="API DinngDonng"
          subtitle="RBNB, DD Stock, DD Maintoto"
          identifierLabel="Email ou telephone"
          identifierPlaceholder="vous@exemple.com"
        />
        <div className="md:pl-6">
          <LoginPanel
            source="bi"
            icon={TrendingUp}
            title="Analytiques (BI-LOCAL)"
            subtitle="Ventes & Commandes, Usine"
            identifierLabel="Email"
            identifierPlaceholder="vous@madjindo.com"
          />
        </div>
      </div>
    </div>
  );
}
