import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Zap,
  Package,
  Receipt,
  Users,
  Settings,
  Gift,
  FileSpreadsheet,
  BookOpen,
  Percent,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const Sidebar = () => {
  const { isOwner, isStaff, user } = useAuth();

  const navItems = [
    {
      to: "/pos",
      label: "Rapid POS",
      subtitle: "15s Quick Billing",
      icon: Zap,
      badge: "Fast",
      badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
    },
    ...(isOwner
      ? [
          {
            to: "/dashboard",
            label: "Dashboard",
            subtitle: "Sales & Insights",
            icon: LayoutDashboard,
          },
        ]
      : []),
    {
      to: "/inventory",
      label: "Inventory",
      subtitle: "Stock & Barcodes",
      icon: Package,
    },
    {
      to: "/invoices",
      label: "Invoices",
      subtitle: "Bills & Thermal Slips",
      icon: Receipt,
    },
    {
      to: "/khata",
      label: "Customer Khata",
      subtitle: "Udhar & Passbook",
      icon: BookOpen,
      badge: "Credit",
      badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
    },
    {
      to: "/loans",
      label: "Byaj Khata (ब्याज)",
      subtitle: "Loans & Interest Book",
      icon: Percent,
      badge: "Loan",
      badgeColor: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20",
    },
    ...(isOwner
      ? [
          {
            to: "/gst-reports",
            label: "GST Reports",
            subtitle: "GSTR-1, 3B & HSN Summary",
            icon: FileSpreadsheet,
            badge: "Tax",
            badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20",
          },
          {
            to: "/offers",
            label: "Offers & Schemes",
            subtitle: "Discounts & Free Gifts",
            icon: Gift,
            badge: "Offers",
            badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
          },
          {
            to: "/staff",
            label: "Staff & PINs",
            subtitle: "Counter Access",
            icon: Users,
          },
          {
            to: "/settings",
            label: "Store Settings",
            subtitle: "GST, UPI & Thermal",
            icon: Settings,
          },
        ]
      : []),
  ];

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-950/70 backdrop-blur-xl flex flex-col justify-between hidden md:flex min-h-[calc(100vh-4rem)]">
      {/* Top Menu Links */}
      <div className="p-4 space-y-1.5 overflow-y-auto flex-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Terminal Menu
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-500/15 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-semibold shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={18}
                  className="stroke-[2] group-hover:scale-110 transition-transform"
                />
                <div>
                  <p className="leading-tight">{item.label}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              {item.badge && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

        {/* Bottom Counter Session Info */}
        <div className="p-4 border-t border-slate-100 dark:border-white/5 space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Terminal Online
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Account:{" "}
              <strong>{isOwner ? "Store Owner (HQ)" : "Staff Member"}</strong>
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              Logged in: {user?.name || "User"}
            </p>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 px-1">
            <span>BillSaathi v2.4</span>
            <span className="text-emerald-500 font-medium">Fast Sync</span>
          </div>
        </div>
      </aside>
    // </>
  );
};

export default Sidebar;

