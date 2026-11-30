import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  Search,
  Printer,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Filter,
  X,
  Download,
  Calendar,
  ArrowUpDown,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import BillReceiptModal from "../components/BillReceiptModal";
import api from "../api";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const Invoices = () => {
  const { alert } = useAlert();

  // Server-side Pagination & Data State
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(10);
  const [isExporting, setIsExporting] = useState(false);

  // Store-wide Aggregate Stats
  const [stats, setStats] = useState({
    totalBills: 0,
    totalRevenue: 0,
    totalTax: 0,
    pendingUdhar: 0,
  });

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [billTypeFilter, setBillTypeFilter] = useState("All"); // "All" | "gst" | "non-gst"
  const [paymentFilter, setPaymentFilter] = useState("All"); // "All" | "Cash" | "UPI" | "Card" | "Udhar"
  const [monthFilter, setMonthFilter] = useState("All"); // "All" | "1" - "12"
  const [yearFilter, setYearFilter] = useState("All"); // "All" | "2026" | "2025" | "2024"
  const [datePreset, setDatePreset] = useState("all"); // "all" | "today" | "yesterday" | "week" | "month" | "fy" | "custom"
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "oldest" | "amount_high" | "amount_low"

  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Helper to compute date range strings based on quick presets
  const computeDateRangeForPreset = (preset) => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === "today") {
      const todayStr = fmt(now);
      return { startDate: todayStr, endDate: todayStr };
    }
    if (preset === "yesterday") {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      const yestStr = fmt(yest);
      return { startDate: yestStr, endDate: yestStr };
    }
    if (preset === "week") {
      const day = now.getDay();
      const diffToMonday = now.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(now.setDate(diffToMonday));
      return { startDate: fmt(startOfWeek), endDate: fmt(new Date()) };
    }
    if (preset === "month") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: fmt(startOfMonth), endDate: fmt(now) };
    }
    if (preset === "fy") {
      // Indian Financial Year (starts April 1)
      const currentYear = now.getFullYear();
      const isPastMarch = now.getMonth() >= 3;
      const fyStartYear = isPastMarch ? currentYear : currentYear - 1;
      const startOfFY = new Date(fyStartYear, 3, 1);
      return { startDate: fmt(startOfFY), endDate: fmt(now) };
    }
    if (preset === "custom") {
      return {
        startDate: customStartDate || undefined,
        endDate: customEndDate || undefined,
      };
    }
    return { startDate: undefined, endDate: undefined };
  };

  // Fetch bills from backend API with server-side pagination & all filters
  const fetchInvoices = useCallback(
    async (currentPage = page) => {
      setLoading(true);
      try {
        const params = {
          page: currentPage,
          limit,
          sortBy,
        };

        if (searchQuery.trim()) {
          params.search = searchQuery.trim();
        }
        if (billTypeFilter !== "All") {
          params.billType = billTypeFilter;
        }
        if (paymentFilter !== "All") {
          params.paymentMethod = paymentFilter;
        }

        // Apply Date Filters
        if (datePreset !== "all") {
          const { startDate, endDate } = computeDateRangeForPreset(datePreset);
          if (startDate) params.startDate = startDate;
          if (endDate) params.endDate = endDate;
        } else {
          // If no preset active, Month and Year filters take precedence
          if (monthFilter !== "All") {
            params.month = monthFilter;
          }
          if (yearFilter !== "All") {
            params.year = yearFilter;
          }
        }

        const res = await api.get("/bills", { params });

        if (res.data?.success) {
          const apiBills = (res.data.bills || []).map((b) => ({
            id: b._id || b.invoiceNumber,
            _id: b._id,
            invoiceNumber: b.invoiceNumber,
            billType:
              b.billType || (Number(b.taxAmount || 0) > 0 ? "gst" : "non-gst"),
            isGstBill:
              b.isGstBill ??
              (b.billType === "gst" || Number(b.taxAmount || 0) > 0),
            shopSnapshot: b.shopSnapshot,
            shop: b.shop,
            customer: b.customer || { name: "Walk-in Customer", phone: "" },
            items: b.items || [],
            subtotal: Number(b.subtotal ?? b.totalAmount),
            taxAmount: Number(b.taxAmount || 0),
            discount: Number(b.discount || 0),
            totalAmount: Number(b.totalAmount || 0),
            paymentMethod:
              b.paymentMethod === "Credit/Khata" ? "Udhar" : b.paymentMethod,
            paymentStatus: b.paymentStatus || "paid",
            dueAmount: Number(b.dueAmount || 0),
            paidAmount: Number(b.paidAmount || 0),
            billedBy: b.createdBy?.name || "Counter POS",
            createdAt: b.createdAt
              ? new Date(b.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : "Today",
            rawCreatedAt: b.createdAt ? new Date(b.createdAt) : new Date(),
          }));

          setInvoices(apiBills);
          setTotalCount(res.data.total || 0);
          setTotalPages(res.data.pages || 1);
          setPage(res.data.page || currentPage);

          if (res.data.stats) {
            setStats({
              totalBills: res.data.stats.totalBills || res.data.total || 0,
              totalRevenue: res.data.stats.totalRevenue || 0,
              totalTax: res.data.stats.totalTax || 0,
              pendingUdhar: res.data.stats.pendingUdhar || 0,
            });
          }
        }
      } catch (err) {
        console.warn("Error fetching /bills from backend:", err.message);
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      limit,
      searchQuery,
      billTypeFilter,
      paymentFilter,
      monthFilter,
      yearFilter,
      datePreset,
      customStartDate,
      customEndDate,
      sortBy,
    ]
  );

  // Trigger fetch when any filter changes
  useEffect(() => {
    fetchInvoices(page);
  }, [
    page,
    billTypeFilter,
    paymentFilter,
    monthFilter,
    yearFilter,
    datePreset,
    customStartDate,
    customEndDate,
    sortBy,
  ]);

  // Handle Search input with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchInvoices(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset all filters to default
  const handleResetFilters = () => {
    setSearchQuery("");
    setBillTypeFilter("All");
    setPaymentFilter("All");
    setMonthFilter("All");
    setYearFilter("All");
    setDatePreset("all");
    setCustomStartDate("");
    setCustomEndDate("");
    setSortBy("newest");
    setPage(1);
  };

  // Check if any filter is actively applied
  const isFiltered =
    searchQuery.trim() !== "" ||
    billTypeFilter !== "All" ||
    paymentFilter !== "All" ||
    monthFilter !== "All" ||
    yearFilter !== "All" ||
    datePreset !== "all" ||
    sortBy !== "newest";

  // Export current filtered invoices to clean CSV file
  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      // Fetch up to 1000 items matching current filter for export
      const params = {
        page: 1,
        limit: 1000,
        sortBy,
      };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (billTypeFilter !== "All") params.billType = billTypeFilter;
      if (paymentFilter !== "All") params.paymentMethod = paymentFilter;

      if (datePreset !== "all") {
        const { startDate, endDate } = computeDateRangeForPreset(datePreset);
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      } else {
        if (monthFilter !== "All") params.month = monthFilter;
        if (yearFilter !== "All") params.year = yearFilter;
      }

      const res = await api.get("/bills", { params });
      const exportBills = res.data?.bills || invoices;

      if (!exportBills.length) {
        alert.warning("No invoices found to export.");
        return;
      }

      const headers = [
        "Invoice Number",
        "Date",
        "Bill Type",
        "Customer Name",
        "Customer Phone",
        "Customer GSTIN",
        "Items Count",
        "Items Detail",
        "Taxable Subtotal (INR)",
        "GST Tax Amount (INR)",
        "Discount (INR)",
        "Total Billed Amount (INR)",
        "Payment Mode",
        "Payment Status",
        "Billed By",
      ];

      const rows = exportBills.map((b) => {
        const itemsDetail = (b.items || [])
          .map((i) => `${i.name} (Qty: ${i.quantity}, Rate: ₹${i.unitPrice})`)
          .join(" | ");
        const isGst = b.isGstBill || b.billType === "gst" || Number(b.taxAmount || 0) > 0;
        const bType = isGst ? "GST Tax Invoice" : "Retail Cash Memo";
        const pMethod = b.paymentMethod === "Credit/Khata" ? "Udhar" : b.paymentMethod || "Cash";
        const dateStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-IN") : "";

        return [
          `"${b.invoiceNumber || ""}"`,
          `"${dateStr}"`,
          `"${bType}"`,
          `"${(b.customer?.name || "Walk-in").replace(/"/g, '""')}"`,
          `"${b.customer?.phone || ""}"`,
          `"${b.customer?.gstin || ""}"`,
          b.items?.length || 0,
          `"${itemsDetail.replace(/"/g, '""')}"`,
          (Number(b.subtotal ?? b.totalAmount)).toFixed(2),
          (Number(b.taxAmount || 0)).toFixed(2),
          (Number(b.discount || 0)).toFixed(2),
          (Number(b.totalAmount || 0)).toFixed(2),
          `"${pMethod}"`,
          `"${b.paymentStatus || "paid"}"`,
          `"${b.createdBy?.name || "Counter POS"}"`,
        ];
      });

      // Include UTF-8 BOM so Excel opens Hindi & currency characters cleanly
      const csvContent =
        "\uFEFF" +
        [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateTag = new Date().toISOString().slice(0, 10);
      link.setAttribute("href", url);
      link.setAttribute("download", `Billsaathi_Invoices_${dateTag}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      alert.success(`Exported ${exportBills.length} invoices to CSV successfully!`);
    } catch (err) {
      alert.error("Failed to generate CSV export.");
    } finally {
      setIsExporting(false);
    }
  };

  // Pagination page pills generator
  const getPagePills = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pagesSet = new Set([1, totalPages, page, page - 1, page + 1]);
    return Array.from(pagesSet)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* ========================================================================= */}
      {/* 1. Header Toolbar & Action Controls                                      */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
            <Receipt size={26} className="text-emerald-500" />
            <span>Invoices & Billing History</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Server-side paginated billing records, GST/Non-GST tax compliance & Udhar Khata settlement
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={isExporting || totalCount === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 shadow-sm transition active:scale-95 disabled:opacity-50"
            title="Download CSV for Excel & Indian Accounting"
          >
            <Download size={14} className={isExporting ? "animate-bounce" : ""} />
            <span>{isExporting ? "Exporting..." : "Export CSV"}</span>
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => fetchInvoices(page)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 hover:border-emerald-500/50 text-slate-700 dark:text-slate-300 shadow-sm transition active:scale-95 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-emerald-500" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Top 4 KPI Summary Cards (Filter-Synchronized in Real-Time)             */}
      {/* ========================================================================= */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {isFiltered ? "Filtered Invoices Summary" : "Store-Wide Billing Summary"}
            </span>
            {isFiltered && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 animate-pulse">
                Filtered View Active
              </span>
            )}
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1 hover:underline"
            >
              <RotateCcw size={12} />
              <span>Reset to All Invoices</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Invoices */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Total Invoices
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {stats.totalBills} Bills
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isFiltered ? "Matching filter criteria" : "GST and retail cash memos"}
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl">
              <FileText size={20} />
            </div>
          </div>

          {/* Card 2: Total Gross Revenue */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Gross Revenue
              </p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                ₹{Number(stats.totalRevenue).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isFiltered ? "Filtered sales revenue" : "Net store billing volume"}
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl">
              <Receipt size={20} />
            </div>
          </div>

          {/* Card 3: GST Tax Collected */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Total GST Collected
              </p>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
                ₹{Number(stats.totalTax).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isFiltered ? "Tax on filtered bills" : "CGST + SGST tax pool"}
              </p>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl">
              <DollarSign size={20} />
            </div>
          </div>

          {/* Card 4: Outstanding Udhar (Khata) */}
          <div
            onClick={() => {
              setPaymentFilter("Udhar");
              setPage(1);
            }}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-500/50 transition"
            title="Click to view all pending Udhar bills"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Outstanding Udhar
              </p>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                ₹{Number(stats.pendingUdhar).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5">
                {isFiltered ? "Filtered pending Khata" : "Click to view pending Khata →"}
              </p>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl">
              <Clock size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Comprehensive Filters Suite                                           */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
        {/* Row 1: Search, Bill Type, Payment Mode, Month, Year, Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* 1. Search Input */}
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice #, customer name, mobile..."
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] pl-10 pr-9 py-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 2. Bill Type Filter (GST vs Non-GST) */}
          <div>
            <select
              value={billTypeFilter}
              onChange={(e) => {
                setBillTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-slate-50/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-sm cursor-pointer"
            >
              <option value="All">All Types (GST & Retail)</option>
              <option value="gst">🧾 GST Tax Invoices</option>
              <option value="non-gst">📄 Non-GST Cash Memos</option>
            </select>
          </div>

          {/* 3. Payment Mode Filter (Including Udhar / Khata) */}
          <div>
            <select
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-slate-50/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-sm cursor-pointer"
            >
              <option value="All">All Payment Modes</option>
              <option value="Cash">Cash (Paid)</option>
              <option value="UPI">UPI (GPay/PhonePe)</option>
              <option value="Card">Card</option>
              <option value="Udhar">⏳ Pending Udhar (Unpaid)</option>
              <option value="Settled">✓ Settled Udhar (Paid)</option>
            </select>
          </div>

          {/* 4. Month Filter */}
          <div>
            <select
              value={monthFilter}
              disabled={datePreset !== "all" && datePreset !== "custom"}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setDatePreset("all");
                setPage(1);
              }}
              className="w-full bg-slate-50/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <option value="All">All Months</option>
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={String(idx + 1)}>
                  📅 {m}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Year Filter */}
          <div>
            <select
              value={yearFilter}
              disabled={datePreset !== "all" && datePreset !== "custom"}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setDatePreset("all");
                setPage(1);
              }}
              className="w-full bg-slate-50/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <option value="All">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>
        </div>

        {/* Row 2: Quick Presets & Sort Order */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/5">
          {/* Quick Date Range Preset Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Calendar size={13} />
              <span>Presets:</span>
            </span>
            {[
              { id: "all", label: "All Time" },
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "week", label: "This Week" },
              { id: "month", label: "This Month" },
              { id: "fy", label: "FY 2026-27" },
              { id: "custom", label: "Custom Range" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setDatePreset(p.id);
                  if (p.id !== "all" && p.id !== "custom") {
                    setMonthFilter("All");
                    setYearFilter("All");
                  }
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                  datePreset === p.id
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Sort By Order */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
              <ArrowUpDown size={13} />
              <span>Sort:</span>
            </span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_high">Highest Amount</option>
              <option value="amount_low">Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* Row 3: Custom Date Pickers (only shown when 'custom' is selected) */}
        {datePreset === "custom" && (
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex flex-wrap items-center gap-3 animate-fadeIn">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              Custom Date Range:
            </span>
            <div className="flex items-center gap-2 text-xs">
              <label className="text-slate-500 font-medium">From:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => {
                  setCustomStartDate(e.target.value);
                  setPage(1);
                }}
                className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label className="text-slate-500 font-medium">To:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => {
                  setCustomEndDate(e.target.value);
                  setPage(1);
                }}
                className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {/* Row 4: Active Filter Chips & Reset All */}
        {isFiltered && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 font-semibold mr-1">Active Filters:</span>
              {searchQuery && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Search: "{searchQuery}"
                  <button onClick={() => setSearchQuery("")}>
                    <X size={11} />
                  </button>
                </span>
              )}
              {billTypeFilter !== "All" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Type: {billTypeFilter === "gst" ? "GST Invoice" : "Retail Cash Memo"}
                  <button onClick={() => setBillTypeFilter("All")}>
                    <X size={11} />
                  </button>
                </span>
              )}
              {paymentFilter !== "All" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Payment: {paymentFilter}
                  <button onClick={() => setPaymentFilter("All")}>
                    <X size={11} />
                  </button>
                </span>
              )}
              {monthFilter !== "All" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Month: {MONTH_NAMES[Number(monthFilter) - 1]}
                  <button onClick={() => setMonthFilter("All")}>
                    <X size={11} />
                  </button>
                </span>
              )}
              {yearFilter !== "All" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Year: {yearFilter}
                  <button onClick={() => setYearFilter("All")}>
                    <X size={11} />
                  </button>
                </span>
              )}
              {datePreset !== "all" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Range: {datePreset.toUpperCase()}
                  <button onClick={() => setDatePreset("all")}>
                    <X size={11} />
                  </button>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset All Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4. Invoices Table                                                         */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Invoice # & Type</th>
                <th className="py-3.5 px-3">Date / Time</th>
                <th className="py-3.5 px-3">Customer Details</th>
                <th className="py-3.5 px-3">Items Summary</th>
                <th className="py-3.5 px-3">Payment & Status</th>
                <th className="py-3.5 px-3 text-right">Tax (₹)</th>
                <th className="py-3.5 px-4 text-right">Total Amount (₹)</th>
                <th className="py-3.5 px-4 text-right">Print / View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw size={18} className="animate-spin text-emerald-500" />
                      <span>Loading invoices from server...</span>
                    </div>
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center">
                    <div className="max-w-xs mx-auto space-y-2 text-slate-400 dark:text-slate-500">
                      <Receipt size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
                        No Invoices Found
                      </p>
                      <p className="text-xs">
                        No transactions match the selected filters. Try broadening your date range or clearing filters.
                      </p>
                      {isFiltered && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 transition"
                        >
                          <RotateCcw size={12} />
                          <span>Clear All Filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const isPending =
                    inv.paymentStatus === "pending" ||
                    inv.paymentStatus === "partially_paid";
                  const isPartiallyPaid = inv.paymentStatus === "partially_paid";
                  const wasUdhar =
                    inv.paymentMethod === "Udhar" ||
                    inv.paymentMethod === "Credit/Khata";

                  const itemsCount = inv.items?.length || 0;
                  const firstItemName = inv.items?.[0]?.name || "Item";

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                    >
                      {/* Invoice # & Bill Type Badge */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-950 dark:text-white">
                          {inv.invoiceNumber}
                        </div>
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          {inv.billingMode === "wholesale" && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wide bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-700/50">
                              📦 थोक
                            </span>
                          )}
                          <span
                            className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wide border ${
                              inv.isGstBill || inv.billType === "gst"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
                                : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20"
                            }`}
                          >
                            {inv.isGstBill || inv.billType === "gst"
                              ? "🧾 GST"
                              : "📄 Non-GST"}
                          </span>
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                        {inv.createdAt}
                      </td>

                      {/* Customer Details */}
                      <td className="py-3.5 px-3">
                        {inv.customer?.companyName && (
                          <p className="font-bold text-slate-900 dark:text-slate-100">
                            {inv.customer.companyName}
                          </p>
                        )}
                        <p className={`font-semibold ${inv.customer?.companyName ? "text-[11px] text-slate-600 dark:text-slate-300" : "text-slate-900 dark:text-slate-100 font-bold"}`}>
                          {inv.customer?.name || "Walk-in Cash Customer"}
                        </p>
                        {inv.customer?.phone && (
                          <p className="text-[10px] text-slate-400 font-mono">
                            {inv.customer.phone}
                          </p>
                        )}
                        {inv.customer?.gstin && (
                          <p className="text-[9px] font-mono text-emerald-700 dark:text-emerald-400">
                            GSTIN: {inv.customer.gstin}
                          </p>
                        )}
                      </td>

                      {/* Items Summary */}
                      <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                        <p className="font-medium truncate max-w-[200px]">
                          {firstItemName}
                          {itemsCount > 1 && (
                            <span className="text-slate-400 text-[10px] ml-1">
                              +{itemsCount - 1} more
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {itemsCount} item{itemsCount !== 1 ? "s" : ""}
                        </p>
                      </td>

                      {/* Unified Payment & Status Column */}
                      <td className="py-3.5 px-3">
                        {isPending ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold border ${
                                isPartiallyPaid
                                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30"
                              }`}
                              title="उधार हिसाब Customer Khata में प्रबंधित होता है"
                            >
                              <Clock
                                size={12}
                                className={isPartiallyPaid ? "text-amber-500" : "text-rose-500"}
                              />
                              <span>
                                {isPartiallyPaid
                                  ? `Partially Paid (Due: ₹${Number(inv.dueAmount || 0).toFixed(2)})`
                                  : `⏳ Udhar (Due: ₹${Number(inv.dueAmount || inv.totalAmount || 0).toFixed(2)})`}
                              </span>
                            </span>

                            <Link
                              to="/khata"
                              className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-semibold inline-flex items-center gap-0.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 px-1.5 py-0.5 rounded-md"
                              title="Customer Khata में जाकर उधारी जमा करें"
                            >
                              <span>खाता</span>
                              <ExternalLink size={9} />
                            </Link>
                          </div>
                        ) : wasUdhar ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                            title="Udhar has been fully paid & settled"
                          >
                            <CheckCircle2 size={12} className="text-emerald-600" />
                            <span>✓ Udhar Settled (Paid)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 size={12} className="text-emerald-600" />
                            <span>
                              {inv.paymentMethod ? `${inv.paymentMethod} (Paid)` : "Paid"}
                            </span>
                          </span>
                        )}
                      </td>

                      {/* Tax Amount */}
                      <td className="py-3.5 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                        ₹{Number(inv.taxAmount).toFixed(2)}
                      </td>

                      {/* Total Amount */}
                      <td className="py-3.5 px-4 text-right font-black font-mono text-sm text-slate-950 dark:text-white whitespace-nowrap">
                        ₹{Number(inv.totalAmount).toFixed(2)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 transition shadow-sm active:scale-95"
                          title="Open A4 & Thermal Print Preview"
                        >
                          <Printer size={13} />
                          <span>Print / View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ========================================================================= */}
        {/* 5. Server-Side Pagination Bar                                            */}
        {/* ========================================================================= */}
        <div className="p-4 border-t border-slate-200 dark:border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50/60 dark:bg-white/[0.01]">
          {/* Record Count info */}
          <div className="text-slate-500 dark:text-slate-400 font-medium">
            {totalCount > 0 ? (
              <span>
                Showing <strong>{(page - 1) * limit + 1}</strong> to{" "}
                <strong>{Math.min(page * limit, totalCount)}</strong> of{" "}
                <strong>{totalCount}</strong> invoices (10 per page)
              </span>
            ) : (
              <span>0 invoices found</span>
            )}
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center gap-1.5">
            {/* First Page Button */}
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(1)}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="First Page"
            >
              <ChevronsLeft size={16} />
            </button>

            {/* Previous Page Button */}
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {/* Page Number Pills */}
            {getPagePills().map((pNum, idx, arr) => {
              const prevNum = arr[idx - 1];
              const showEllipsis = prevNum && pNum - prevNum > 1;

              return (
                <React.Fragment key={pNum}>
                  {showEllipsis && (
                    <span className="px-1 text-slate-400 select-none">...</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition ${
                      page === pNum
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                        : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                    }`}
                  >
                    {pNum}
                  </button>
                </React.Fragment>
              );
            })}

            {/* Next Page Button */}
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>

            {/* Last Page Button */}
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(totalPages)}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Last Page"
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Bill Receipt & Print Modal */}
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