/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  Sparkles, 
  Workflow, 
  Layers, 
  FileCheck, 
  ArrowRight, 
  FileCheck2, 
  Smile, 
  Zap, 
  Settings, 
  HelpCircle,
  Phone,
  Printer,
  ChevronRight
} from "lucide-react";
import ClientForm from "./components/ClientForm";
import WorkerDashboard from "./components/WorkerDashboard";
import AdminPanel from "./components/AdminPanel";
import LoginModal from "./components/LoginModal";
import { translations, Language } from "./translations";

export default function App() {
  // Session Access States
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [role, setRole] = useState<"admin" | "worker" | null>(null);
  const [workerName, setWorkerName] = useState<string>("");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [currentView, setCurrentView] = useState<"client" | "portal">("client");

  // Language State
  const [lang, setLang] = useState<Language>("en");

  // Worker Profile Setup
  const [showWorkerNamePrompt, setShowWorkerNamePrompt] = useState(false);
  const [tempWorkerName, setTempWorkerName] = useState("");

  // Order Success Receipt Overlay
  const [successReceipt, setSuccessReceipt] = useState<{ id: string; name: string } | null>(null);

  // High Performance "Speed toggle" for Slow Mobile Phones
  const [slowPhoneMode, setSlowPhoneMode] = useState(false);

  // Restore sessions and translation preferences on load
  useEffect(() => {
    const savedToken = localStorage.getItem("veraca_session_token");
    const savedRole = localStorage.getItem("veraca_session_role") as "admin" | "worker" | null;
    const savedWorkerName = localStorage.getItem("veraca_worker_name");
    const savedLang = localStorage.getItem("veraca_lang") as Language | null;

    if (savedToken && savedRole) {
      setSessionToken(savedToken);
      setRole(savedRole);
      setCurrentView("portal");
      if (savedWorkerName) {
        setWorkerName(savedWorkerName);
      }
    }
    if (savedLang && ["en", "fr", "ar"].includes(savedLang)) {
      setLang(savedLang);
    }
  }, []);

  const handleLoginSuccess = (roleVal: "admin" | "worker", tokenVal: string) => {
    setShowLoginModal(false);
    setSessionToken(tokenVal);
    setRole(roleVal);

    localStorage.setItem("veraca_session_token", tokenVal);
    localStorage.setItem("veraca_session_role", roleVal);

    if (roleVal === "worker") {
      setShowWorkerNamePrompt(true);
    } else {
      setWorkerName("Administrator");
      setCurrentView("portal");
    }
  };

  const handleConfirmWorkerName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempWorkerName.trim()) return;

    const formattedName = tempWorkerName.trim();
    setWorkerName(formattedName);
    localStorage.setItem("veraca_worker_name", formattedName);
    setShowWorkerNamePrompt(false);
    setCurrentView("portal");
  };

  const handleLogout = () => {
    localStorage.clear();
    setSessionToken(null);
    setRole(null);
    setWorkerName("");
    setCurrentView("client");
  };

  const handleOrderSubmitted = (orderId: string, clientName: string) => {
    setSuccessReceipt({ id: orderId, name: clientName });
  };

  const t = translations[lang];

  return (
    <div 
      dir={t.dir}
      className={`min-h-screen bg-[#050505] text-[#e5e5e5] selection:bg-yellow-400 selection:text-black font-sans transition-all decoration-none ${
        t.dir === "rtl" ? "text-right" : "text-left"
      } ${
        slowPhoneMode ? "subpixel-antialiased" : "antialiased"
      }`}
    >
      
      {/* Decorative premium header gradient lines (Hidden in speedphone mode) */}
      {!slowPhoneMode && (
        <div className="h-1.5 w-full bg-gradient-to-r from-yellow-500 via-yellow-400 to-amber-500 shadow-md"></div>
      )}

      {/* Primary Top Header Navigation */}
      <nav id="master-nav" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between border-b border-zinc-900/60 gap-4 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-2">
          <div 
            onClick={() => setCurrentView("client")}
            className="text-xl sm:text-2xl font-black italic tracking-tighter cursor-pointer select-none uppercase"
          >
            Veraca<span className="text-yellow-400">.</span>store
          </div>
          <span className="hidden sm:inline-block rounded-full bg-zinc-900 border border-zinc-850 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-zinc-500 mt-1">
            {t.common.terminal}
          </span>
        </div>

        {/* View Swapper & Access Buttons */}
        <div className="flex items-center gap-3 ml-auto mr-0 rtl:mr-auto rtl:ml-0">
          
          {/* Language Selection Dropdown */}
          <div className="relative">
            <select
              id="lang-selector"
              value={lang}
              onChange={(e) => {
                const val = e.target.value as Language;
                setLang(val);
                localStorage.setItem("veraca_lang", val);
              }}
              className="appearance-none rounded-xl border border-zinc-900 bg-zinc-950 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-yellow-450 hover:border-zinc-800 focus:outline-none transition-all cursor-pointer font-sans"
              style={{
                backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23eab308' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: t.dir === 'rtl' ? 'left 0.5rem center' : 'right 0.5rem center',
                backgroundSize: '10px',
                paddingLeft: t.dir === 'rtl' ? '1.75rem' : '0.625rem',
                paddingRight: t.dir === 'rtl' ? '0.625rem' : '1.75rem',
              }}
            >
              <option value="en">EN 🇺🇸</option>
              <option value="fr">FR 🇫🇷</option>
              <option value="ar">AR 🇩🇿</option>
            </select>
          </div>

          {/* Slow Phone Toggle */}
          <button
            onClick={() => setSlowPhoneMode(!slowPhoneMode)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[10px] uppercase tracking-wider font-bold transition-all ${
              slowPhoneMode 
                ? "bg-yellow-400/10 border-yellow-400 text-yellow-400" 
                : "bg-zinc-950 border-zinc-900 hover:border-zinc-800 text-zinc-400"
            }`}
            title="Toggle lightweight simple rendering for older processors"
          >
            <Zap className={`h-3 w-3 ${slowPhoneMode ? "fill-current" : ""}`} />
            {slowPhoneMode ? t.nav.fastRenderingBtn : t.nav.speedModeBtn}
          </button>

          {sessionToken ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (currentView === "portal") {
                    setCurrentView("client");
                  } else {
                    setCurrentView("portal");
                  }
                }}
                className="rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 px-4 py-2 text-xs font-black uppercase tracking-wider text-yellow-400 transition"
              >
                {currentView === "portal" ? `← ${t.common.clientPortal}` : `⚙️ ${t.common.dashboard}`}
              </button>
              <button
                onClick={handleLogout}
                className="hidden md:inline-block rounded-xl border border-transparent hover:border-red-900/20 px-3 py-2 text-xs font-semibold text-zinc-500 hover:text-red-400"
              >
                {t.common.logout}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLoginModal(true)}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-semibold tracking-wider uppercase text-zinc-400 hover:text-white hover:border-zinc-700 transition"
            >
              {t.nav.privateAccessBtn}
            </button>
          )}
        </div>
      </nav>

      {/* Worker Nickname setup Prompt Overlay */}
      {showWorkerNamePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4" dir={t.dir}>
          <div className="w-full max-w-sm rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-2xl">
            <h2 className="text-lg font-black text-white uppercase tracking-tight">
              {t.prompt.title}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {t.prompt.desc}
            </p>
            <form onSubmit={handleConfirmWorkerName} className="mt-4 space-y-4">
              <input
                type="text"
                required
                value={tempWorkerName}
                onChange={(e) => setTempWorkerName(e.target.value)}
                placeholder={t.prompt.placeholder}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400"
                autoFocus
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-yellow-400 p-3 font-semibold text-black hover:bg-yellow-350 active:scale-[0.98]"
              >
                {t.prompt.btn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success Receipt Dialog Overlay */}
      {successReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4" dir={t.dir}>
          <div className="w-full max-w-md rounded-3xl border-2 border-yellow-400/20 bg-zinc-950 p-6 shadow-2xl animate-in zoom-in duration-200 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-yellow-400/10 text-yellow-500 mb-4">
              <FileCheck2 className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight">
              {t.receipt.title}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {t.receipt.desc}
            </p>

            <div className="rounded-2xl bg-zinc-900/40 border border-zinc-900 p-4 my-5 space-y-3.5 text-left rtl:text-right">
              <div className="flex justify-between items-center border-b border-zinc-900 pb-2 gap-4">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">{t.receipt.orderCode}</span>
                <span className="text-xs font-mono font-bold text-yellow-400 uppercase select-all">{successReceipt.id}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">{t.receipt.client}</span>
                <span className="text-xs font-bold text-white max-w-[160px] truncate">{successReceipt.name}</span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">{t.receipt.state}</span>
                <span className="inline-flex px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold text-[9px] uppercase">
                  {t.receipt.awaiting}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-zinc-450 leading-relaxed max-w-[320px] mx-auto">
                {t.receipt.footerDesc}
              </p>
              <div className="border-t border-zinc-900 pt-3 flex flex-col gap-2 mt-4">
                <button
                  onClick={() => setSuccessReceipt(null)}
                  className="w-full rounded-xl bg-yellow-400 p-3 text-xs font-black uppercase text-black hover:bg-yellow-350 shadow-sm"
                >
                  {t.receipt.closeBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEWPORT BODY CONTAINER */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10" dir={t.dir}>

         {/* VIEW 1: CLIENT FRONTEND LANDING */}
         {currentView === "client" && (
          <div className="space-y-12 animate-in fade-in duration-300">
            
            {/* HERO PROMOTIONAL BLOCK */}
            <header className="text-center max-w-2xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-1 rounded-full bg-yellow-405 text-black px-3 py-1 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="h-3 w-3 fill-current" /> {t.hero.badge}
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tighter uppercase text-white">
                {t.hero.title1} <br className="hidden sm:inline" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-300">{t.hero.title2}</span>
              </h1>
              <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed">
                {t.hero.desc}
              </p>
            </header>

            {/* QUICK STEPS INSTRUCTION BANNER (Reduced memory, responsive CSS layout) */}
            {!slowPhoneMode && (
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4 p-1.5 rounded-3xl bg-zinc-950/20 border border-zinc-900 border-dashed max-w-4xl mx-auto">
                {[
                  {
                    step: t.steps.step1,
                    title: t.steps.step1Title,
                    desc: t.steps.step1Desc
                  },
                  {
                    step: t.steps.step2,
                    title: t.steps.step2Title,
                    desc: t.steps.step2Desc
                  },
                  {
                    step: t.steps.step3,
                    title: t.steps.step3Title,
                    desc: t.steps.step3Desc
                  }
                ].map((item, idx) => (
                  <div key={idx} className="glass-card rounded-2xl p-4 flex gap-3.5 items-start">
                    <span className="text-xl font-mono font-black text-yellow-455 shrink-0 select-none">
                      {item.step}
                    </span>
                    <div className={t.dir === "rtl" ? "text-right" : "text-left"}>
                      <h4 className="text-xs font-bold text-white uppercase tracking-tight">{item.title}</h4>
                      <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* CLIENT UPLOAD COMPONENT PORTAL */}
            <div id="service-client-wrapper" className="max-w-xl mx-auto">
              <ClientForm onSuccess={handleOrderSubmitted} lang={lang} />
            </div>

            {/* QUICK INFORMATION & FAQs TO REDUCE CLIENT FRICTION (Excellent for Slow devices fallback info) */}
            <section className="border-t border-zinc-900/70 pt-8 max-w-4xl mx-auto">
              <h3 className="text-base font-black uppercase mb-4 text-center tracking-normal text-zinc-400">
                {t.faq.title}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="glass-card rounded-xl p-4">
                  <h4 className="text-xs font-bold text-white uppercase tracking-tight flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-yellow-500" /> {t.faq.q1}
                  </h4>
                  <p className="text-zinc-500 text-[11px] mt-1.5 leading-relaxed">
                    {t.faq.a1}
                  </p>
                </div>
                <div className="glass-card rounded-xl p-4">
                  <h4 className="text-xs font-bold text-white uppercase tracking-tight flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-yellow-500" /> {t.faq.q2}
                  </h4>
                  <p className="text-zinc-500 text-[11px] mt-1.5 leading-relaxed">
                    {t.faq.a2}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: LOGGED IN PORTAL WORKSTATIONS */}
        {currentView === "portal" && sessionToken && (
          <div className="space-y-6">
            
            {/* Conditional Sub Dashboards based on roles of authenticated tokens */}
            {role === "admin" ? (
              <AdminPanel token={sessionToken} onLogout={handleLogout} lang={lang} />
            ) : role === "worker" ? (
              <WorkerDashboard token={sessionToken} workerName={workerName} onLogout={handleLogout} lang={lang} />
            ) : (
              <div className="rounded-2xl bg-red-950/20 border border-red-900 p-8 text-center space-y-4">
                <ShieldAlert className="h-10 w-10 text-red-500 mx-auto" />
                <h3 className="text-lg font-black text-white uppercase">Access Credentials Corrupted</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Verification parameters did not match. Please sign out and login from private credentials key once more.
                </p>
                <button
                  onClick={handleLogout}
                  className="rounded-xl bg-red-500/10 px-4 py-2 text-xs font-bold text-red-400 border border-red-900"
                >
                  Clear Corrupt Access
                </button>
              </div>
            )}

          </div>
        )}

      </main>

      {/* LOGIN MODAL OVERLAY TRIGGERED BY PRIVATE ACCESS BUTTON */}
      {showLoginModal && (
        <LoginModal
          onLoginSuccess={handleLoginSuccess}
          onClose={() => setShowLoginModal(false)}
          lang={lang}
        />
      )}

      {/* CUSTOM FOOTER CREDITS */}
      <footer className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-zinc-900/60 mt-16 text-center space-y-3" dir={t.dir}>
        <p className="text-zinc-550 text-[10px] uppercase font-bold tracking-widest">
          {t.footer.copy.replace("2500", new Date().getFullYear().toString())}
        </p>
        <p className="text-zinc-700 text-[10px] leading-relaxed max-w-md mx-auto">
          {t.footer.desc}
        </p>
      </footer>

    </div>
  );
}
