/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { translations, Language } from "../translations";

interface LoginModalProps {
  onLoginSuccess: (role: "admin" | "worker", token: string) => void;
  onClose: () => void;
  lang?: Language;
}

export default function LoginModal({ onLoginSuccess, onClose, lang = "en" }: LoginModalProps) {
  const t = translations[lang];
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError(lang === "ar" ? "الرجاء إدخال كلمة المرور" : lang === "fr" ? "Veuillez entrer un mot de passe" : "Please enter a password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      onLoginSuccess(data.role, data.token);
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4" dir={t.dir}>
      <div 
        id="login-modal-container"
        className="glass-card w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in fade-in duration-200"
      >
        <div className="flex justify-between items-start mb-6">
          <div className={t.dir === "rtl" ? "text-right" : "text-left"}>
            <h2 className="text-xl font-bold tracking-tight text-white uppercase">
              {lang === "ar" ? (
                <span>دخول <span className="text-yellow-400">لوحة التحكم</span></span>
              ) : lang === "fr" ? (
                <span>Accès <span className="text-yellow-400">Tableau de Bord</span></span>
              ) : (
                <span>Dashboard <span className="text-yellow-400">Access</span></span>
              )}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {t.login.subtitle}
            </p>
          </div>
          <button 
            id="close-login-btn"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={t.dir === "rtl" ? "text-right" : "text-left"}>
            <label className="block text-xs font-semibold tracking-wider text-zinc-400 uppercase mb-2">
              {t.login.pwdLabel}
            </label>
            <input
              id="password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5 text-white placeholder-zinc-600 focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400"
              autoFocus
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-950/50 border border-red-900/50 p-3 text-xs text-red-400 text-left rtl:text-right">
              ⚠️ {error}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              id="submit-login-btn"
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-yellow-400 p-3 font-bold text-black hover:bg-yellow-350 active:scale-[0.98] transition disabled:opacity-50"
            >
              {loading ? t.login.verifying : t.login.btn}
            </button>
            <div className="text-center text-[10px] text-zinc-650 mt-1">
              {t.login.hint}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
