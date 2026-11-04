import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BRAND, menu } from "../data/siteData.js";
import ThemeToggle from "./ThemeToggle.jsx";
import Logo from "./Logo.jsx";
import {
  ArrowRight,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Users,
  Lock,
  Store,
  KeyRound,
  CheckCircle2,
} from "lucide-react";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [signInOpen, setSignInOpen] = useState(false);
  const [loginModal, setLoginModal] = useState({
    open: false,
    role: "user",
    id: "",
    password: "",
  });
  const [loginSuccess, setLoginSuccess] = useState(false);
  const location = useLocation();

  useEffect(() => {
    function handleOpenLogin(e) {
      const { role = "user", id = "", password = "" } = e.detail || {};
      setLoginModal({ open: true, role, id, password });
    }
    window.addEventListener("open-login-modal", handleOpenLogin);
    return () => window.removeEventListener("open-login-modal", handleOpenLogin);
  }, []);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 20);
      setProgress(total > 0 ? (y / total) * 100 : 0);
    }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSignInOpen(false);
  }, [location.pathname]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginSuccess(true);
    setTimeout(() => {
      setLoginSuccess(false);
      setLoginModal({ open: false, role: "admin" });
    }, 2200);
  };

  const linkClass = ({ isActive }) =>
    `relative px-3.5 py-2 text-sm font-medium transition-all duration-200 rounded-lg ${
      isActive
        ? "text-brand-600 dark:text-brand-400 bg-brand-50/80 dark:bg-brand-500/10 font-semibold"
        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/50"
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-slate-200/80 bg-white/85 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-[#030712]/85"
            : "bg-white/50 dark:bg-[#030712]/50 backdrop-blur-md border-b border-transparent"
        }`}
      >
        {/* Top micro announcement bar */}
        <div className="bg-gradient-to-r from-brand-700 via-emerald-600 to-electric-600 px-4 py-1.5 text-center text-xs font-medium text-white">
          <div className="container-x flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3" /> New in 2026
            </span>
            <span className="hidden sm:inline">Automated GST E-Invoicing & UPI Instant Settlement is live!</span>
            <Link to="/features" className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 hover:text-white/90">
              Explore Features <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="container-x flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="group inline-flex items-center">
            <Logo size="md" subtitle="Fintech OS for Business" />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            {menu.map((m) => (
              <NavLink key={m.path} to={m.path} className={linkClass} end>
                {m.label}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {/* Sign In Dropdown with Admin & User Options */}
            <div
              className="relative hidden sm:block"
              onMouseLeave={() => setSignInOpen(false)}
            >
              <button
                onClick={() => setSignInOpen(!signInOpen)}
                onMouseEnter={() => setSignInOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-brand-400"
              >
                <span>Sign In</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    signInOpen ? "rotate-180 text-brand-500" : "text-slate-400"
                  }`}
                />
              </button>

              {/* Dropdown Menu */}
              {signInOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-68 rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-slate-900/95 animate-pop z-50">
                  <button
                    onClick={() => {
                      setSignInOpen(false);
                      setLoginModal({ open: true, role: "user", id: "", password: "" });
                    }}
                    className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/40 group"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0 mt-0.5">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">Shop Owner Login</span>
                        <span className="rounded bg-emerald-100 px-1 py-0.2 text-[9px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          UserPanel
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                        Store billing, live inventory &amp; POS counter
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setSignInOpen(false);
                      setLoginModal({ open: true, role: "admin", id: "", password: "" });
                    }}
                    className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/60 group mt-1"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 group-hover:scale-110 transition-transform shrink-0 mt-0.5">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">Super Admin</span>
                        <span className="rounded bg-slate-100 px-1 py-0.2 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          SaaS HQ
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                        Platform founder &amp; subscriptions control
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <Link
              to="/register"
              className="btn-primary !px-4 !py-2 text-xs sm:!px-5 sm:!py-2.5 sm:text-sm"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              onClick={() => setOpen(!open)}
              aria-label="Toggle navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <div className="border-b border-slate-200/80 bg-white/95 px-4 py-5 backdrop-blur-2xl dark:border-white/10 dark:bg-[#030712]/95 lg:hidden animate-pop">
            <nav className="flex flex-col gap-1.5">
              {menu.map((m) => (
                <NavLink
                  key={m.path}
                  to={m.path}
                  className={linkClass}
                  onClick={() => setOpen(false)}
                  end
                >
                  {m.label}
                </NavLink>
              ))}

              {/* Mobile Sign In Portals */}
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-3">
                  Sign In Portals
                </span>
                <button
                  onClick={() => {
                    setOpen(false);
                    setLoginModal({ open: true, role: "user", id: "", password: "" });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Store className="h-4 w-4 text-emerald-500" />
                  <span>Shop Owner Login (UserPanel)</span>
                </button>
                <button
                  onClick={() => {
                    setOpen(false);
                    setLoginModal({ open: true, role: "admin", id: "", password: "" });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4 text-slate-400" />
                  <span>Super Admin Login (AdminPanel)</span>
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="btn-primary w-full justify-center"
                >
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="btn-outline w-full justify-center"
                >
                  Book a Demo
                </Link>
              </div>
            </nav>
          </div>
        )}

        {/* Reading scroll progress indicator */}
        <div
          className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-brand-500 via-emerald-400 to-electric-500 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </header>

      {/* =========================================================================
          INTERACTIVE SIGN IN MODAL (ADMIN & USER PORTAL SWITCHER)
      ========================================================================= */}
      {loginModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md bg-black/60 animate-pop">
          {/* Backdrop Click Closes */}
          <div
            className="absolute inset-0"
            onClick={() => setLoginModal({ open: false, role: "admin" })}
          />

          <div className="relative w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-7 shadow-2xl dark:border-white/15 dark:bg-slate-900 z-10">
            {/* Close Button */}
            <button
              onClick={() => setLoginModal({ open: false, role: "admin" })}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Portal Switcher Tabs */}
            <div className="inline-flex w-full items-center rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                onClick={() => setLoginModal({ ...loginModal, role: "user" })}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  loginModal.role === "user"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                }`}
              >
                <Store className="h-3.5 w-3.5 text-emerald-500" />
                <span>Shop Owner (UserPanel)</span>
              </button>

              <button
                onClick={() => setLoginModal({ ...loginModal, role: "admin" })}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  loginModal.role === "admin"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                <span>Super Admin (AdminPanel)</span>
              </button>
            </div>

            {/* Role Header */}
            <div className="mt-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                {loginModal.role === "user" ? (
                  <Store className="h-6 w-6 text-emerald-500" />
                ) : (
                  <ShieldCheck className="h-6 w-6 text-brand-600 dark:text-brand-400" />
                )}
              </div>
              <h3 className="mt-3 font-heading text-xl font-bold text-slate-900 dark:text-white">
                {loginModal.role === "user" ? "Shop Owner Login (UserPanel)" : "Super Admin Panel (SaaS HQ)"}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {loginModal.role === "user"
                  ? "Apna registered mobile number aur password daalkar store dashboard & POS billing access karein."
                  : "SaaS platform master access for managing all registered shops, subscriptions & revenue."}
              </p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {loginModal.role === "user" ? "Shop Registered Mobile / POS ID" : "Super Admin Master Email / ID"}
                </label>
                <input
                  key={`${loginModal.role}-${loginModal.id}`}
                  required
                  defaultValue={
                    loginModal.id ||
                    (loginModal.role === "user" ? "9876543210" : "superadmin@billsaathi.com")
                  }
                  className="input !text-xs !py-2.5"
                  placeholder={loginModal.role === "user" ? "Enter 10-digit mobile number" : "Enter super admin email"}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {loginModal.role === "user" ? "Shop Account Password" : "Master Admin Password"}
                  </label>
                  <a href="#forgot" className="text-[11px] text-brand-600 dark:text-brand-400 hover:underline">
                    Forgot?
                  </a>
                </div>
                <input
                  key={`pwd-${loginModal.role}-${loginModal.password}`}
                  required
                  type="password"
                  defaultValue={loginModal.password || "••••••••"}
                  className="input !text-xs !py-2.5"
                  placeholder="Enter password"
                />
              </div>

              <button
                type="submit"
                className="btn-primary w-full !py-3 text-xs font-bold justify-center shadow-lg"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {loginModal.role === "user" ? "Sign In to User Panel" : "Sign In to Super Admin HQ"}
                </span>
              </button>

              {loginSuccess && (
                <div className="animate-pop flex items-center gap-2 rounded-xl bg-emerald-500/15 p-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Authentication Successful! Loading your dashboard...</span>
                </div>
              )}
            </form>

            {/* Bottom Demo Switchers */}
            <div className="mt-6 border-t border-slate-100 pt-4 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400">
              <span>New to BillSaathi? </span>
              <Link
                to="/register"
                onClick={() => setLoginModal({ open: false, role: "admin", id: "", password: "" })}
                className="font-bold text-brand-600 hover:underline dark:text-brand-400"
              >
                Register Shop &amp; Get Passwords
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
