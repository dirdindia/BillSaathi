import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Sun, Moon, ShoppingBag, LogOut, 
  Store, ShieldCheck, User, Zap, ChevronDown, Gift, FileSpreadsheet,
  LayoutDashboard, Package, Receipt, BookOpen, Phone, Tag, Percent, Menu
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";

export const Navbar = () => {
  const { user, isOwner, isStaff, shopSettings, logout } = useAuth();
  const { alert } = useAlert();
  const navigate = useNavigate();

  // Dark mode state
  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains("dark") ||
      localStorage.getItem("theme") === "dark";
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Outside click & Escape key listener to close menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  const handleLogout = async () => {
    const confirmed = await alert.confirm(
      "Are you sure you want to log out?",
      "Logout Confirmation"
    );
    if (confirmed) {
      logout();
      navigate("/login");
      alert.info("You have been logged out successfully.");
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full h-16 border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-obsidian-950/80 backdrop-blur-xl transition-colors duration-200">
      <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        
        {/* Left: Store Name / Brand */}
        <div className="flex items-center gap-3">
          <Link to={isOwner ? "/dashboard" : "/pos"} className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition">
              <ShoppingBag size={20} className="stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">
                  {shopSettings.storeName}
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  POS
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                {isOwner ? "Admin HQ" : "Billing POS"}
              </p>
            </div>
          </Link>
        </div>

        {/* Center / Quick Desktop Navigation */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            to="/pos"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition shadow-sm"
          >
            <Zap size={14} className="text-emerald-500" />
            <span>15s Rapid Billing</span>
          </Link>

          {isOwner && (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
            >
              Dashboard
            </Link>
          )}
          <Link
            to="/inventory"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            Inventory
          </Link>
          <Link
            to="/invoices"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            Invoices
          </Link>
          <Link
            to="/khata"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 transition"
          >
            <BookOpen size={13} className="text-amber-500" />
            <span>Khata</span>
          </Link>
          <Link
            to="/loans"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-purple-700 dark:text-purple-400 hover:bg-purple-500/10 transition"
          >
            <Percent size={13} className="text-purple-500" />
            <span>Byaj (ब्याज)</span>
          </Link>
        </div>

        {/* Right: Actions, Theme & Unified Shop / User Dropdown Menu */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
          </button>

          {/* User Profile & Shop Menu Pill (jisme Desktop par Shop Info + Logout, aur Mobile par Full Menu) */}
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 bg-slate-50/50 dark:bg-white/[0.02] transition"
              title="Shop Menu & Profile"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs uppercase">
                {user?.name ? user.name[0] : "U"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight truncate max-w-[120px]">
                  {user?.name || "Cashier"}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                  {isOwner ? "Admin Owner" : "Staff POS"}
                </p>
              </div>
              <ChevronDown
                size={14}
                className={`text-slate-400 transition-transform duration-200 ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {menuOpen && (
              <>
                {/* Mobile backdrop for easy dismissal */}
                <div
                  className="md:hidden fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-[1px]"
                  onClick={() => setMenuOpen(false)}
                />

                <div className="absolute right-0 mt-2 w-72 max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-2xl py-2 z-50 animate-fadeIn text-xs">
                  
                  {/* Shop & User Profile Information Header (Desktop + Mobile) */}
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 mb-1.5">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center font-bold text-base shadow-sm">
                        {user?.name ? user.name[0].toUpperCase() : "U"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate text-sm">
                          {user?.name || "User"}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate font-mono">
                          {user?.phone || user?.email || ""}
                        </p>
                      </div>
                    </div>

                    {/* Shop Details Card */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1.5 text-[11px]">
                      <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Store size={12} /> Store:
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
                          {shopSettings?.storeName || "My Store"}
                        </span>
                      </div>

                      {shopSettings?.category && (
                        <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                          <span className="text-slate-400 flex items-center gap-1">
                            <Tag size={12} /> Category:
                          </span>
                          <span className="capitalize font-medium text-slate-800 dark:text-slate-200">
                            {shopSettings.category}
                          </span>
                        </div>
                      )}

                      {shopSettings?.gstin && (
                        <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                          <span className="text-slate-400 flex items-center gap-1">
                            <ShieldCheck size={12} /> GSTIN:
                          </span>
                          <span className="font-mono text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">
                            {shopSettings.gstin}
                          </span>
                        </div>
                      )}

                      {shopSettings?.phone && (
                        <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                          <span className="text-slate-400 flex items-center gap-1">
                            <Phone size={12} /> Contact:
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-700 dark:text-slate-300">
                            {shopSettings.phone}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span
                        className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                          isOwner
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20"
                        }`}
                      >
                        {isOwner ? "👑 Admin Owner" : "💼 Staff Member"}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {shopSettings?.gstType === "regular" ? "GST Registered" : "Composition / Retail"}
                      </span>
                    </div>
                  </div>

                  {/* ========================================================================= */}
                  {/* MOBILE-ONLY NAVIGATION MENU (Hidden on Desktop because Desktop has Sidebar) */}
                  {/* ========================================================================= */}
                  <div className="block md:hidden">
                    <div className="px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Terminal Navigation
                    </div>

                    <Link
                      to="/pos"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-500/10 hover:text-emerald-600 transition"
                    >
                      <Zap size={15} className="text-emerald-500" />
                      <div>
                        <p className="font-semibold leading-tight">Rapid POS Billing</p>
                        <p className="text-[10px] text-slate-400">15s Quick Counter</p>
                      </div>
                    </Link>

                    {isOwner && (
                      <Link
                        to="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                      >
                        <LayoutDashboard size={15} className="text-indigo-500" />
                        <div>
                          <p className="font-semibold leading-tight">Dashboard</p>
                          <p className="text-[10px] text-slate-400">Sales & Insights</p>
                        </div>
                      </Link>
                    )}

                    <Link
                      to="/inventory"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                    >
                      <Package size={15} className="text-amber-500" />
                      <div>
                        <p className="font-semibold leading-tight">Inventory</p>
                        <p className="text-[10px] text-slate-400">Stock & Barcodes</p>
                      </div>
                    </Link>

                    <Link
                      to="/invoices"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                    >
                      <Receipt size={15} className="text-teal-500" />
                      <div>
                        <p className="font-semibold leading-tight">Invoices</p>
                        <p className="text-[10px] text-slate-400">Bills & Thermal Slips</p>
                      </div>
                    </Link>

                    <Link
                      to="/khata"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-amber-50/60 dark:hover:bg-amber-500/10 hover:text-amber-700 transition"
                    >
                      <BookOpen size={15} className="text-amber-600" />
                      <div>
                        <p className="font-semibold leading-tight">Customer Khata (उधार)</p>
                        <p className="text-[10px] text-slate-400">Udhar & Passbook</p>
                      </div>
                    </Link>

                    <Link
                      to="/loans"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-purple-50/60 dark:hover:bg-purple-500/10 hover:text-purple-700 transition"
                    >
                      <Percent size={15} className="text-purple-600" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold leading-tight">Byaj / Loan Khata (ब्याज)</p>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            Loan
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">Monthly Interest & Passbook</p>
                      </div>
                    </Link>

                    {isOwner && (
                      <>
                        <div className="border-t border-slate-100 dark:border-white/5 my-1" />
                        <div className="px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Compliance & Store Admin
                        </div>

                        <Link
                          to="/gst-reports"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                        >
                          <FileSpreadsheet size={15} className="text-blue-500" />
                          <div>
                            <p className="font-semibold leading-tight">GST Reports & Returns</p>
                            <p className="text-[10px] text-slate-400">GSTR-1, 3B & HSN Summary</p>
                          </div>
                        </Link>

                        <Link
                          to="/offers"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                        >
                          <Gift size={15} className="text-rose-500" />
                          <div>
                            <p className="font-semibold leading-tight">Offers & Schemes</p>
                            <p className="text-[10px] text-slate-400">Discounts & Free Gifts</p>
                          </div>
                        </Link>

                        <Link
                          to="/staff"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                        >
                          <ShieldCheck size={15} className="text-violet-500" />
                          <div>
                            <p className="font-semibold leading-tight">Staff Management</p>
                            <p className="text-[10px] text-slate-400">Counter Permissions & PINs</p>
                          </div>
                        </Link>

                        <Link
                          to="/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                        >
                          <Store size={15} className="text-slate-500" />
                          <div>
                            <p className="font-semibold leading-tight">Store & GST Settings</p>
                            <p className="text-[10px] text-slate-400">UPI, Print & Profiles</p>
                          </div>
                        </Link>
                      </>
                    )}

                    <div className="border-t border-slate-100 dark:border-white/5 my-1.5" />
                  </div>

                  {/* Desktop Quick Settings Shortcut (Only on desktop) */}
                  {isOwner && (
                    <div className="hidden md:block">
                      <Link
                        to="/settings"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                      >
                        <Store size={15} className="text-slate-500" />
                        <span className="font-medium">Store & GST Settings</span>
                      </Link>
                      <div className="border-t border-slate-100 dark:border-white/5 my-1.5" />
                    </div>
                  )}

                  {/* Logout Button (Desktop + Mobile) */}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 font-bold transition"
                  >
                    <LogOut size={15} />
                    <span>Log Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
