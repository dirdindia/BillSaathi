import React, { useState, useEffect } from "react";
import {
  Receipt,
  Search,
  Printer,
  Share2,
  DollarSign,
  QrCode,
  Calendar,
  CheckCircle,
  Clock,
  ArrowUpDown,
  BookOpen
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { INITIAL_INVOICES } from "../data/mockData";
import BillReceiptModal from "../components/BillReceiptModal";
import api from "../api";

export const Invoices = () => {
  const { alert } = useAlert();

  // Load invoices
  const [invoices, setInvoices] = useState(() => {
    try {
      const stored = localStorage.getItem("billsaathi_invoices");
      return stored ? JSON.parse(stored) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem("billsaathi_invoices", JSON.stringify(invoices));
  }, [invoices]);

  // Dynamic API Fetch: Load bills from backend using api.js with bearer token
  useEffect(() => {
    api
      .get("/bills")
      .then((res) => {
        if (res.data?.bills && Array.isArray(res.data.bills) && res.data.bills.length > 0) {
          const apiBills = res.data.bills.map((b) => ({
            id: b._id || b.invoiceNumber,
            invoiceNumber: b.invoiceNumber,
            customer: b.customer || { name: "Walk-in Customer", phone: "" },
            items: b.items || [],
            subtotal: b.subtotal || b.totalAmount,
            taxAmount: b.taxAmount || 0,
            discount: b.discount || 0,
            totalAmount: b.totalAmount,
            paymentMethod: b.paymentMethod === "Credit/Khata" ? "Udhar" : b.paymentMethod,
            paymentStatus: b.paymentStatus || "paid",
            billedBy: b.createdBy?.name || "Cashier",
            createdAt: new Date(b.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          }));

          // Merge without duplicates
          setInvoices((prev) => {
            const existingIds = new Set(prev.map((p) => p.invoiceNumber));
            const newOnes = apiBills.filter((ab) => !existingIds.has(ab.invoiceNumber));
            return [...newOnes, ...prev];
          });
        }
      })
      .catch((err) => {
        console.warn("Backend /bills fetch skipped or unauthorized:", err.message);
      });
  }, []);

  // Compute metrics
  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const pendingUdhar = invoices
    .filter((inv) => inv.paymentStatus === "pending" || inv.paymentMethod === "Udhar")
    .reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);

  // Filter invoices
  const filteredInvoices = invoices.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customer?.name?.toLowerCase().includes(q) ||
      inv.customer?.phone?.includes(q);

    const matchesPayment =
      paymentFilter === "All" || inv.paymentMethod === paymentFilter;

    const matchesStatus =
      statusFilter === "All" || inv.paymentStatus === statusFilter;

    return matchesSearch && matchesPayment && matchesStatus;
  });

  // Mark pending Udhar invoice as paid
  const handleSettleUdhar = async (inv) => {
    const confirmed = await alert.confirm(
      `Mark Bill #${inv.invoiceNumber} for ₹${inv.totalAmount} as fully Paid?`,
      "Settle Khata Payment"
    );
    if (confirmed) {
      setInvoices((prev) =>
        prev.map((i) =>
          i.id === inv.id ? { ...i, paymentStatus: "paid" } : i
        )
      );
      alert.success(`Bill #${inv.invoiceNumber} marked as Paid!`);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt size={24} className="text-emerald-500" />
            <span>Invoices & Billing History</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            View, reprint thermal receipts, and track cash/digital/udhar payments
          </p>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Invoices Generated
          </p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {invoices.length} Bills
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Gross Amount
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            ₹{totalBilled.toLocaleString("en-IN", { minimumFractionDigits: 1 })}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Outstanding Udhar / Khata
          </p>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            ₹{pendingUdhar.toLocaleString("en-IN", { minimumFractionDigits: 1 })}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice number, customer name or phone..."
            className="input pl-10 pr-4 py-2.5 text-xs"
          />
        </div>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500"
        >
          <option value="All">Payment: All Modes</option>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Card">Card</option>
          <option value="Udhar">Udhar (Khata)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500"
        >
          <option value="All">Status: All</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-3">Date / Time</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items Summary</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Total (₹)</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filteredInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition"
                >
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                    {inv.invoiceNumber}
                  </td>

                  <td className="py-3 px-3 text-slate-500">
                    {inv.createdAt || "Today"}
                  </td>

                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {inv.customer?.name || "Walk-in"}
                    </p>
                    {inv.customer?.phone && (
                      <p className="text-[10px] text-slate-400">{inv.customer.phone}</p>
                    )}
                  </td>

                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    <span className="font-medium">{inv.items?.length || 1} items</span>
                    <span className="text-[10px] text-slate-400 block truncate max-w-[180px]">
                      {inv.items?.map((i) => i.name).join(", ")}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300">
                      {inv.paymentMethod}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    {inv.paymentStatus === "pending" || inv.paymentMethod === "Udhar" ? (
                      <button
                        onClick={() => handleSettleUdhar(inv)}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition"
                        title="Click to mark as paid"
                      >
                        Pending Udhar
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Paid
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white">
                    ₹{Number(inv.totalAmount).toFixed(1)}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition"
                    >
                      <Printer size={13} />
                      <span>Slip</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400 dark:text-slate-500">
                    No invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Modal */}
      {selectedInvoice && (
        <BillReceiptModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};

export default Invoices;

