import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { 
  ShoppingBag, Lock, Phone, Eye, EyeOff, 
  ArrowRight, ShieldCheck, UserCheck, Mail
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";

export const Login = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginOwner, loginStaff, isAuthenticated, isOwner } = useAuth();
  const { alert } = useAlert();

  // Tab: 'owner' or 'staff' (dynamic from URL query param ?tab=staff or ?tab=owner)
  const tabParam = searchParams.get("tab") === "staff" ? "staff" : "owner";
  const [activeTab, setActiveTab] = useState(tabParam);

  // Sync tab with URL query parameter
  useEffect(() => {
    const currentTabInUrl = searchParams.get("tab") === "staff" ? "staff" : "owner";
    if (currentTabInUrl !== activeTab) {
      setActiveTab(currentTabInUrl);
    }
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      return next;
    });
  };

  // Shop Owner Form State
  const [ownerIdentifier, setOwnerIdentifier] = useState(searchParams.get("phone") || "");
  const [ownerPassword, setOwnerPassword] = useState(searchParams.get("pass") || "");
  const [showOwnerPassword, setShowOwnerPassword] = useState(false);

  // Staff Form State (SaaS Standard ID + Password)
  const [staffIdentifier, setStaffIdentifier] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  // Loading state
  const [loading, setLoading] = useState(false);

  // If already authenticated, redirect
  useEffect(() => {
    if (isAuthenticated) {
      navigate(isOwner ? "/dashboard" : "/pos", { replace: true });
    }
  }, [isAuthenticated, isOwner, navigate]);

  // Handle URL notifications
  useEffect(() => {
    if (searchParams.get("registered")) {
      alert.success("Registration successful! Please login to your store HQ.");
    }
    if (searchParams.get("expired")) {
      alert.warning("Your session has expired. Please log in again.");
    }
  }, [searchParams, alert]);

  // Handle Shop Owner Login
  const handleOwnerSubmit = async (e) => {
    e.preventDefault();
    if (!ownerIdentifier.trim()) {
      alert.warning("Please enter your registered mobile number or email.");
      return;
    }
    if (!ownerPassword) {
      alert.warning("Please enter your account password.");
      return;
    }

    setLoading(true);
    try {
      await loginOwner({
        identifier: ownerIdentifier.trim(),
        password: ownerPassword,
      });
      alert.success("Welcome back! Loading Shop Owner HQ...");
      navigate("/dashboard");
    } catch (err) {
      alert.error(err.message || "Login failed! Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Staff Login (ID + Password like Owner)
  const handleStaffSubmit = async (e) => {
    e.preventDefault();
    if (!staffIdentifier.trim()) {
      alert.warning("Please enter your Staff Mobile Number, ID, or Email.");
      return;
    }
    if (!staffPassword) {
      alert.warning("Please enter your staff password.");
      return;
    }

    setLoading(true);
    try {
      await loginStaff({
        identifier: staffIdentifier.trim(),
        password: staffPassword,
      });
      alert.success("Staff login successful! Loading POS Terminal...");
      navigate("/pos");
    } catch (err) {
      alert.error(err.message || "Invalid staff credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-obsidian-950 relative overflow-hidden transition-colors duration-200">
      
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/10 dark:bg-teal-500/15 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main SaaS Login Card */}
      <div className="w-full max-w-md relative z-10 my-4">
        
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 mx-auto flex items-center justify-center text-white shadow-xl shadow-emerald-500/25 mb-3">
            <ShoppingBag size={28} className="stroke-[2.2]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            BillSaathi <span className="text-emerald-500">SaaS</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Retail POS & Business Management Portal
          </p>
        </div>

        <div className="bg-white/90 dark:bg-obsidian-900/90 backdrop-blur-2xl border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
          
          {/* Dual Tab Switcher */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-white/5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => switchTab("owner")}
              className={`py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition ${
                activeTab === "owner"
                  ? "bg-white dark:bg-emerald-500 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <ShieldCheck size={16} />
              <span>Shop Owner (HQ)</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab("staff")}
              className={`py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition ${
                activeTab === "staff"
                  ? "bg-white dark:bg-emerald-500 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <UserCheck size={16} />
              <span>Staff Login</span>
            </button>
          </div>

          {/* TAB 1: Shop Owner Login */}
          {activeTab === "owner" && (
            <form onSubmit={handleOwnerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mobile Number / Email ID
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone size={16} />
                  </span>
                  <input
                    type="text"
                    value={ownerIdentifier}
                    onChange={(e) => setOwnerIdentifier(e.target.value)}
                    placeholder="Enter 10-digit mobile or registered email"
                    className="input pl-10"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert.info("Please use your registered account password.");
                    }}
                    className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Forgot?
                  </a>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showOwnerPassword ? "text" : "password"}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOwnerPassword(!showOwnerPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    {showOwnerPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span>Login to Admin HQ</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 2: Staff Login (ID + Password like Owner) */}
          {activeTab === "staff" && (
            <form onSubmit={handleStaffSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Staff ID / Mobile Number / Email
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone size={16} />
                  </span>
                  <input
                    type="text"
                    value={staffIdentifier}
                    onChange={(e) => setStaffIdentifier(e.target.value)}
                    placeholder="Enter staff mobile, ID or email"
                    className="input pl-10"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showStaffPassword ? "text" : "password"}
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    placeholder="Enter staff password"
                    className="input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPassword(!showStaffPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    {showStaffPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Provided by your Shop Owner in Staff Management
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span>Login to Staff POS</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Footer Link to Landing Page */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-white/5 text-center">
            <a
              href="http://localhost:5173/#register"
              className="text-xs text-slate-500 hover:text-emerald-500 dark:text-slate-400 transition"
            >
              Don't have a shop account? <span className="font-semibold underline">Register new shop</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
