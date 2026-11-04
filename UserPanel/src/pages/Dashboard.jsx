import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Receipt,
  Users,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Zap,
  CreditCard,
  QrCode,
  DollarSign,
  Package
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { INITIAL_PRODUCTS, INITIAL_INVOICES } from "../data/mockData";
import BillReceiptModal from "../components/BillReceiptModal";

export const Dashboard = () => {
  const { user, shopSettings } = useAuth();

  // Load products & invoices
  const [products] = useState(() => {
    try {
      const stored = localStorage.getItem("billsaathi_products");
      return stored ? JSON.parse(stored) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [invoices] = useState(() => {
    try {
      const stored = localStorage.getItem("billsaathi_invoices");
      return stored ? JSON.parse(stored) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Compute metrics
  const totalSalesToday = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const totalBillsToday = invoices.length;
  const cashSales = invoices
    .filter((inv) => inv.paymentMethod === "Cash")
    .reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const upiSales = invoices
    .filter((inv) => inv.paymentMethod === "UPI" || inv.paymentMethod === "Card")
    .reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);

  // Low stock products (stock <= 10)
  const lowStockProducts = products.filter((p) => p.stock <= 10);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-xl shadow-emerald-500/15">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              <span>Shop Owner Admin HQ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaste, {user?.name || "Store Owner"}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mt-1">
              Here is your live business summary for <strong>{shopSettings.storeName}</strong>. All counters are active and synced.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/pos"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-emerald-700 font-bold text-xs sm:text-sm hover:bg-emerald-50 transition shadow-lg"
            >
              <Zap size={18} className="fill-emerald-600 text-emerald-600" />
              <span>Launch 15s POS Billing</span>
            </Link>
          </div>
        </div>

        {/* Decorative background shapes */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Total Sales */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Today's Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              ₹{totalSalesToday.toLocaleString("en-IN", { minimumFractionDigits: 1 })}
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
              <ArrowUpRight size={14} />
              <span>+18.4% vs yesterday</span>
            </p>
          </div>
        </div>

        {/* Metric 2: Total Bills */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Bills Generated
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Receipt size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {totalBillsToday} Bills
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Average ticket: ₹{totalBillsToday > 0 ? (totalSalesToday / totalBillsToday).toFixed(1) : 0}
            </p>
          </div>
        </div>

        {/* Metric 3: Payment Split */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Cash vs Digital
            </span>
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <QrCode size={18} />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">💵 Cash:</span>
              <span className="font-bold text-slate-800 dark:text-white">₹{cashSales.toFixed(0)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">📱 UPI / Card:</span>
              <span className="font-bold text-slate-800 dark:text-white">₹{upiSales.toFixed(0)}</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-emerald-500 h-full rounded-full"
                style={{
                  width: totalSalesToday > 0 ? `${(cashSales / totalSalesToday) * 100}%` : "50%",
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Metric 4: Low Stock Warnings */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Low Stock Alert
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400">
              {lowStockProducts.length} Items
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Need immediate supplier reorder
            </p>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Low Stock Table + Recent Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Recent Invoices (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">
                Recent Sales & Invoices
              </h2>
              <p className="text-xs text-slate-500">Live invoices from all counters</p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-white/5 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="pb-2.5">Invoice #</th>
                  <th className="pb-2.5">Customer</th>
                  <th className="pb-2.5">Items</th>
                  <th className="pb-2.5">Mode</th>
                  <th className="pb-2.5 text-right">Amount</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {invoices.slice(0, 5).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 font-semibold text-slate-900 dark:text-white">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">
                      {inv.customer?.name || "Walk-in"}
                    </td>
                    <td className="py-3 text-slate-500">
                      {inv.items?.length || 1} items
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300">
                        {inv.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900 dark:text-white">
                      ₹{Number(inv.totalAmount).toFixed(1)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => setSelectedReceipt(inv)}
                        className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Low Stock Warnings (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>Low Stock Warning</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  {lowStockProducts.length} Items
                </span>
              </h2>
              <p className="text-xs text-slate-500">Stock level is below reorder threshold</p>
            </div>
            <Link
              to="/inventory"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Restock</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-3">
            {lowStockProducts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                All inventory levels are healthy! 👍
              </p>
            ) : (
              lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Category: {p.category} | Selling: ₹{p.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 px-2 py-1 rounded-lg bg-amber-500/10 inline-block">
                      {p.stock} left
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Printable Receipt Preview Modal */}
      {selectedReceipt && (
        <BillReceiptModal
          invoice={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;

