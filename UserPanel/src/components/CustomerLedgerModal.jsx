import React, { useState, useEffect, useRef } from "react";
import {
  Printer,
  X,
  Share2,
  FileText,
  Receipt,
  RotateCcw,
  BookOpen,
  ArrowDownLeft,
  ArrowUpRight,
  QrCode,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export const CustomerLedgerModal = ({ isOpen, onClose, customer }) => {
  const { shopSettings } = useAuth();
  const [printFormat, setPrintFormat] = useState("a4"); // 'a4' | 'thermal-80'
  const [loading, setLoading] = useState(true);
  const [fullCustomer, setFullCustomer] = useState(customer);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ totalDebit: 0, totalCredit: 0 });

  // Server-safe filters & pagination
  const [period, setPeriod] = useState("30days"); // '30days' | 'thisMonth' | '3months' | 'all' | 'custom'
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [txType, setTxType] = useState("ALL"); // 'ALL' | 'DEBIT' | 'CREDIT'
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25); // Default 25 items (fits 1 A4 page without server load)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  const receiptRef = useRef(null);

  // Helper to compute start & end date strings based on selected period
  const getDateRangeForPeriod = (selectedPeriod) => {
    const today = new Date();
    const endStr = today.toISOString().split("T")[0];

    if (selectedPeriod === "30days") {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      return { start: past.toISOString().split("T")[0], end: endStr };
    }
    if (selectedPeriod === "thisMonth") {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      return { start: firstDay.toISOString().split("T")[0], end: endStr };
    }
    if (selectedPeriod === "3months") {
      const past = new Date();
      past.setDate(past.getDate() - 90);
      return { start: past.toISOString().split("T")[0], end: endStr };
    }
    if (selectedPeriod === "all") {
      return { start: "", end: "" };
    }
    return { start: startDate, end: endDate };
  };

  // Fetch paginated & filtered statement from backend
  const fetchLedgerStatement = async (
    targetPage = 1,
    targetPeriod = period,
    customStart = startDate,
    customEnd = endDate,
    targetType = txType,
    targetLimit = limit
  ) => {
    if (!customer?._id) return;
    try {
      setLoading(true);

      let sDate = "";
      let eDate = "";
      if (targetPeriod === "custom") {
        sDate = customStart;
        eDate = customEnd;
      } else {
        const range = getDateRangeForPeriod(targetPeriod);
        sDate = range.start;
        eDate = range.end;
      }

      const params = new URLSearchParams({
        page: targetPage.toString(),
        limit: targetLimit.toString(),
      });
      if (sDate) params.append("startDate", sDate);
      if (eDate) params.append("endDate", eDate);
      if (targetType && targetType !== "ALL") params.append("type", targetType);

      const res = await api.get(
        `/customers/${customer._id}?${params.toString()}`
      );
      if (res.data?.success) {
        setFullCustomer(res.data.customer || customer);
        setTransactions(res.data.transactions || []);
        setSummary(res.data.summary || { totalDebit: 0, totalCredit: 0 });
        if (res.data.pagination) {
          setPagination(res.data.pagination);
          setPage(res.data.pagination.page);
        }
      }
    } catch (err) {
      console.error("Failed to load filtered ledger statement:", err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load when modal opens
  useEffect(() => {
    if (isOpen && customer?._id) {
      setPeriod("30days");
      setTxType("ALL");
      setPage(1);
      setLimit(25);
      fetchLedgerStatement(1, "30days", "", "", "ALL", 25);
    }
  }, [isOpen, customer?._id]);

  if (!isOpen || !customer) return null;

  // Handle Filter Changes
  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    setPage(1);
    if (newPeriod !== "custom") {
      fetchLedgerStatement(1, newPeriod, "", "", txType, limit);
    }
  };

  const handleTypeChange = (newType) => {
    setTxType(newType);
    setPage(1);
    fetchLedgerStatement(1, period, startDate, endDate, newType, limit);
  };

  const handleLimitChange = (newLimit) => {
    setLimit(newLimit);
    setPage(1);
    fetchLedgerStatement(1, period, startDate, endDate, txType, newLimit);
  };

  // Resolve Store details
  const storeName = shopSettings?.storeName || "BillSaathi Store";
  const storeTagline = shopSettings?.tagline || "";
  const storePhone = shopSettings?.phone || "";
  const storeAltPhone = shopSettings?.altPhone || "";
  const storeGstin = shopSettings?.gstin || "";
  const storeAddress = [
    shopSettings?.address,
    shopSettings?.city,
    shopSettings?.state,
    shopSettings?.pincode ? `PIN - ${shopSettings.pincode}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const upiId = shopSettings?.upiId || "";
  const upiName = shopSettings?.upiName || storeName;

  const currentBal = Number(fullCustomer?.currentBalance || 0);
  const isDebtor = currentBal > 0;
  const isAdvance = currentBal < 0;

  // Dynamic UPI QR Link
  const upiQrData =
    upiId && isDebtor
      ? `upi://pay?pa=${upiId}&pn=${encodeURIComponent(
          upiName
        )}&am=${currentBal.toFixed(2)}&cu=INR&tn=Khata-Settlement`
      : "";
  const upiQrUrl = upiQrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=150x150&margin=2&data=${encodeURIComponent(
        upiQrData
      )}`
    : "";

  const handlePrint = () => {
    window.print();
  };

  const getPeriodDisplayLabel = () => {
    if (period === "30days") return "Last 30 Days (पिछले 30 दिन)";
    if (period === "thisMonth") return "This Month (इस महीने का खाता)";
    if (period === "3months") return "Last 3 Months (पिछले 3 महीने)";
    if (period === "all") return "All Time Records (शुरुआत से अब तक)";
    if (period === "custom") {
      return `${startDate || "Start"} to ${endDate || "Today"}`;
    }
    return "Custom Period";
  };

  const handleWhatsAppShare = () => {
    const phone = fullCustomer?.phone;
    if (!phone) {
      alert("Customer mobile number not available!");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const message =
      `Namaste *${fullCustomer.name}* ji! 📋\n\n` +
      `Aapka *${storeName}* me Khata Statement:\n` +
      `Avadhi (Period): *${getPeriodDisplayLabel()}*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `• Total Udhar (Debit): *₹${(summary.totalDebit || 0).toFixed(2)}*\n` +
      `• Total Jama (Credit): *₹${(summary.totalCredit || 0).toFixed(2)}*\n` +
      `• Kul Baaki (Net Balance): *₹${Math.abs(currentBal).toFixed(2)}* ${
        isDebtor ? "(उधार बाकी)" : isAdvance ? "(एडवांस जमा)" : "(चुकता)"
      }\n` +
      `• Total Records: *${pagination.total}*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      (upiId && isDebtor
        ? `\n💳 *Direct UPI Se Pay Karein:*\nUPI ID: \`${upiId}\`\nGooglePay / PhonePe / Paytm se turant pay karein.\n`
        : "") +
      `\nStatement Date: ${new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}\n` +
      (storePhone ? `Dukan Sampark: ${storePhone}\n` : "") +
      `Dhanyawad! 🙏`;

    const encodedMsg = encodeURIComponent(message);
    window.open(`https://wa.me/${fullPhone}?text=${encodedMsg}`, "_blank");
  };

  const isA4 = printFormat === "a4";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-3 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      {/* Modal Card */}
      <div
        className={`bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl sm:rounded-3xl w-full shadow-2xl overflow-hidden my-auto mx-auto flex flex-col transition-all max-h-[96vh] ${
          isA4 ? "max-w-5xl" : "max-w-md"
        }`}
      >
        {/* ========================================================================= */}
        {/* Top Control Bar (Format switch & Close) - Hidden in Print                 */}
        {/* ========================================================================= */}
        <div className="no-print flex flex-wrap items-center justify-between px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] gap-2.5 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <BookOpen size={17} />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Passbook Statement: {fullCustomer.name}</span>
                <span className="font-mono text-slate-500 text-xs">
                  ({fullCustomer.phone})
                </span>
              </h3>
              <p className="text-[10px] text-slate-400">
                Print or PDF Download • Filter by Date & Print Page by Page
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-white/10 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPrintFormat("a4")}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition ${
                  isA4
                    ? "bg-white dark:bg-obsidian-900 text-slate-900 dark:text-white shadow-sm font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <FileText size={13} />
                <span>A4 Statement</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat("thermal-80")}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition ${
                  !isA4
                    ? "bg-white dark:bg-obsidian-900 text-slate-900 dark:text-white shadow-sm font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Receipt size={13} />
                <span>Thermal Slip (80mm)</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 transition"
              title="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Filter Toolbar (Server-Safe Date & Page Controls) - Hidden in Print       */}
        {/* ========================================================================= */}
        <div className="no-print p-3 sm:px-6 bg-slate-100/70 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0">
          {/* Period Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1 mr-1">
              <Calendar size={13} />
              <span>अवधि (Period):</span>
            </span>

            {[
              { id: "30days", label: "30 दिन (30 Days)" },
              { id: "thisMonth", label: "इस महीने (This Month)" },
              { id: "3months", label: "3 महीने (3 Months)" },
              { id: "all", label: "सभी (All Records)" },
              { id: "custom", label: "कस्टम (Custom)" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePeriodChange(p.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  period === p.id
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm"
                    : "bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Date Range Inputs */}
          {period === "custom" && (
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-white/10">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input py-0.5 px-2 text-xs w-32 border-0 bg-transparent font-medium"
              />
              <span className="text-slate-400 text-xs">से</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input py-0.5 px-2 text-xs w-32 border-0 bg-transparent font-medium"
              />
              <button
                type="button"
                onClick={() =>
                  fetchLedgerStatement(1, "custom", startDate, endDate, txType, limit)
                }
                className="btn-primary py-1 px-2.5 text-xs font-bold"
              >
                लागू करें
              </button>
            </div>
          )}

          {/* Type Filter & Rows per page */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-500 font-semibold">प्रकार:</span>
              <select
                value={txType}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="input py-1 px-2 text-xs w-auto font-medium"
              >
                <option value="ALL">सभी (Debit + Credit)</option>
                <option value="DEBIT">सिर्फ उधार (Debit Only)</option>
                <option value="CREDIT">सिर्फ जमा (Credit Only)</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-500 font-semibold">प्रति पेज:</span>
              <select
                value={limit}
                onChange={(e) => handleLimitChange(Number(e.target.value))}
                className="input py-1 px-2 text-xs w-auto font-medium"
              >
                <option value={15}>15 एंट्रीज</option>
                <option value={25}>25 एंट्रीज (1 A4 Page)</option>
                <option value={50}>50 एंट्रीज (Max Limit)</option>
              </select>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Scrollable Printable Statement Body                                       */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto overflow-x-auto bg-slate-100/90 dark:bg-black/60 p-2 sm:p-5 flex flex-col items-center">
          {/* Page-by-Page Navigator Banner (Hidden in Print) */}
          {pagination.totalPages > 1 && (
            <div className="no-print w-full max-w-[208mm] mb-3 p-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 rounded-xl flex items-center justify-between text-xs shadow-sm">
              <span className="text-blue-900 dark:text-blue-200 font-medium">
                📄 <strong>Page-by-Page Print Ready:</strong> Page{" "}
                <strong>{page}</strong> of <strong>{pagination.totalPages}</strong> (Showing{" "}
                {transactions.length} of {pagination.total} entries).
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!pagination.hasPrev || loading}
                  onClick={() =>
                    fetchLedgerStatement(page - 1, period, startDate, endDate, txType, limit)
                  }
                  className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 disabled:opacity-40 font-bold flex items-center gap-1 transition hover:bg-slate-50"
                  title="Previous page"
                >
                  <ChevronLeft size={13} />
                  <span>Prev Page</span>
                </button>

                <span className="font-mono font-bold px-2 py-0.5 bg-blue-100 dark:bg-blue-900/60 rounded text-blue-900 dark:text-blue-100">
                  {page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNext || loading}
                  onClick={() =>
                    fetchLedgerStatement(page + 1, period, startDate, endDate, txType, limit)
                  }
                  className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 disabled:opacity-40 font-bold flex items-center gap-1 transition hover:bg-slate-50"
                  title="Next page"
                >
                  <span>Next Page</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-slate-400 text-xs">
              <RotateCcw className="animate-spin inline-block mr-2" size={18} />
              Loading statement records (Optimized for speed)...
            </div>
          ) : isA4 ? (
            /* =================================================================== */
            /* A4 FORMAT: FULL PROFESSIONAL LEDGER STATEMENT                        */
            /* =================================================================== */
            <div
              ref={receiptRef}
              id="printable-ledger"
              className="a4-ledger w-full max-w-[208mm] bg-white text-slate-900 p-6 sm:p-8 rounded-xl shadow-md border border-slate-200 text-xs font-sans leading-relaxed my-2 select-text"
              style={{ minHeight: "260mm" }}
            >
              {/* 1. Header (Store Name, Info, Statement Title) */}
              <div className="pb-4 border-b-2 border-slate-900">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-slate-950 font-serif">
                      {storeName}
                    </h1>
                    {storeTagline && (
                      <p className="text-xs text-slate-600 italic mt-0.5">
                        {storeTagline}
                      </p>
                    )}
                    {storeAddress && (
                      <p className="text-[11px] text-slate-600 mt-1 max-w-md">
                        {storeAddress}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 mt-1">
                      {storePhone && <span>📞 Phone: {storePhone}</span>}
                      {storeAltPhone && <span>/ {storeAltPhone}</span>}
                      {storeGstin && (
                        <span className="font-mono font-bold">
                          GSTIN: {storeGstin}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Statement Meta */}
                  <div className="text-right flex flex-col items-end shrink-0">
                    <span className="inline-block px-3 py-1 bg-slate-900 text-white text-[11px] font-black tracking-wider uppercase rounded">
                      Customer Ledger Statement
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">
                      ग्राहक खाता पासबुक
                    </span>
                    <p className="text-[10px] text-slate-600 font-mono mt-1.5">
                      Period: <strong className="text-slate-900">{getPeriodDisplayLabel()}</strong>
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      Date:{" "}
                      <strong>
                        {new Date().toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </strong>{" "}
                      {pagination.totalPages > 1 && (
                        <span className="font-bold text-blue-700 ml-1">
                          (Page {page} of {pagination.totalPages})
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Customer Profile & Financial Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-200">
                {/* Left: Customer Info */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Customer Account (ग्राहक विवरण):
                  </span>
                  <p className="text-sm font-bold text-slate-950">
                    {fullCustomer.name}
                  </p>
                  <p className="text-xs font-mono text-slate-700">
                    📞 Mobile: <strong>{fullCustomer.phone}</strong>
                  </p>
                  {fullCustomer.address && (
                    <p className="text-[11px] text-slate-600">
                      📍 {fullCustomer.address}
                    </p>
                  )}
                  {fullCustomer.gstin && (
                    <p className="text-[11px] font-mono font-semibold text-blue-700">
                      GSTIN: {fullCustomer.gstin}
                    </p>
                  )}
                </div>

                {/* Right: Net Statement Balance Box */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                        Period Udhar (Debit)
                      </span>
                      <p className="text-xs font-bold font-mono text-rose-600 mt-0.5">
                        ₹{(summary.totalDebit || 0).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                        Period Jama (Credit)
                      </span>
                      <p className="text-xs font-bold font-mono text-emerald-600 mt-0.5">
                        ₹{(summary.totalCredit || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-600 uppercase block">
                        Net Outstanding Balance (कुल बाकी)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {isDebtor
                          ? "Amount Customer Owes Shop"
                          : isAdvance
                          ? "Advance Deposited by Customer"
                          : "Account Fully Settled"}
                      </span>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-lg font-black font-mono ${
                          isDebtor
                            ? "text-rose-600"
                            : isAdvance
                            ? "text-blue-600"
                            : "text-emerald-600"
                        }`}
                      >
                        ₹
                        {Math.abs(currentBal).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded font-sans ${
                          isDebtor
                            ? "bg-rose-100 text-rose-700"
                            : isAdvance
                            ? "bg-blue-100 text-blue-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {isDebtor ? "● Udhar Baaki" : isAdvance ? "● Advance" : "✓ Nil Clear"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Detailed Transaction Ledger Table */}
              <div className="py-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                    Statement Entries ({transactions.length} of {pagination.total} Total)
                  </h4>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Showing {(page - 1) * limit + 1} -{" "}
                    {Math.min(page * limit, pagination.total)}
                  </span>
                </div>

                <table className="w-full text-left text-xs border border-slate-300 rounded overflow-hidden">
                  <thead className="bg-slate-100 border-b border-slate-300 text-[10px] uppercase font-bold text-slate-700">
                    <tr>
                      <th className="py-2 px-2.5 w-8 text-center border-r border-slate-300">
                        #
                      </th>
                      <th className="py-2 px-2.5 w-24 border-r border-slate-300">
                        Date & Time
                      </th>
                      <th className="py-2 px-2.5 w-24 text-center border-r border-slate-300">
                        Type
                      </th>
                      <th className="py-2 px-2.5 border-r border-slate-300">
                        Particulars / Description
                      </th>
                      <th className="py-2 px-2.5 text-right w-24 border-r border-slate-300">
                        Debit (उधार ₹)
                      </th>
                      <th className="py-2 px-2.5 text-right w-24 border-r border-slate-300">
                        Credit (जमा ₹)
                      </th>
                      <th className="py-2 px-2.5 text-right w-28">
                        Balance (₹)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                    {transactions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-slate-400 font-sans text-xs"
                        >
                          No transactions found for the selected period / filters.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx, idx) => {
                        const isDebit = tx.type === "DEBIT";
                        const isCredit = tx.type === "CREDIT";

                        return (
                          <tr
                            key={tx._id}
                            className={
                              idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"
                            }
                          >
                            <td className="py-2 px-2 text-center text-slate-400 font-sans text-[10px] border-r border-slate-200">
                              {(page - 1) * limit + idx + 1}
                            </td>

                            {/* Date */}
                            <td className="py-2 px-2.5 font-sans text-[10px] text-slate-600 border-r border-slate-200">
                              {new Date(tx.date || tx.createdAt).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </td>

                            {/* Type Badge */}
                            <td className="py-2 px-2.5 text-center border-r border-slate-200">
                              {isDebit ? (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200 font-sans">
                                  <ArrowDownLeft size={9} />
                                  <span>Debit (उधार)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 font-sans">
                                  <ArrowUpRight size={9} />
                                  <span>Credit (जमा)</span>
                                </span>
                              )}
                            </td>

                            {/* Details */}
                            <td className="py-2 px-2.5 font-sans text-[11px] border-r border-slate-200">
                              <span className="font-medium text-slate-800">
                                {tx.notes ||
                                  (isDebit
                                    ? "Udhar Goods Purchase"
                                    : "Payment Received")}
                              </span>
                              {tx.bill?.invoiceNumber && (
                                <span className="text-[10px] font-mono text-blue-700 block">
                                  Invoice: #{tx.bill.invoiceNumber}
                                </span>
                              )}
                              {tx.referenceNumber && (
                                <span className="text-[9px] font-mono text-slate-500 block">
                                  Ref: {tx.referenceNumber} ({tx.paymentMethod})
                                </span>
                              )}
                            </td>

                            {/* Debit Amount */}
                            <td className="py-2 px-2.5 text-right font-bold text-rose-600 border-r border-slate-200">
                              {isDebit ? `₹${tx.amount.toFixed(2)}` : "-"}
                            </td>

                            {/* Credit Amount */}
                            <td className="py-2 px-2.5 text-right font-bold text-emerald-600 border-r border-slate-200">
                              {isCredit ? `₹${tx.amount.toFixed(2)}` : "-"}
                            </td>

                            {/* Balance After */}
                            <td className="py-2 px-2.5 text-right font-bold text-slate-900">
                              ₹{Number(tx.balanceAfter || 0).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  {/* Totals Table Footer */}
                  <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-400 font-mono text-xs">
                    <tr>
                      <td
                        colSpan={4}
                        className="py-2.5 px-3 text-right font-sans uppercase text-[11px] text-slate-700"
                      >
                        Total for this Period ({pagination.total} Entries):
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-rose-700">
                        ₹{(summary.totalDebit || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-emerald-700">
                        ₹{(summary.totalCredit || 0).toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right ${
                          isDebtor ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        ₹{Math.abs(currentBal).toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>

                {pagination.totalPages > 1 && (
                  <p className="text-[10px] text-slate-500 text-center mt-2 italic font-sans">
                    Showing Page {page} of {pagination.totalPages} (Entries {(page - 1) * limit + 1} to {Math.min(page * limit, pagination.total)}).
                    {page < pagination.totalPages && " Agla hisab Page " + (page + 1) + " par hai."}
                  </p>
                )}
              </div>

              {/* 4. Payment Info (UPI QR & Bank Details) + Signatory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-300 print-avoid-break">
                {/* Left: Payment Options & QR Code */}
                <div>
                  {isDebtor && upiId ? (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
                      {upiQrUrl && (
                        <div className="bg-white p-1 rounded border border-slate-200 shrink-0">
                          <img
                            src={upiQrUrl}
                            alt="UPI Payment QR"
                            className="w-20 h-20"
                          />
                        </div>
                      )}
                      <div className="text-[11px] space-y-0.5">
                        <span className="font-bold text-slate-900 block flex items-center gap-1">
                          <QrCode size={13} className="text-emerald-600" />
                          <span>Scan QR Code to Pay</span>
                        </span>
                        <p className="text-slate-600">
                          Scan using GPay, PhonePe, Paytm, BHIM.
                        </p>
                        <p className="font-mono font-bold text-slate-800">
                          UPI ID: <span className="text-blue-700">{upiId}</span>
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Amount: ₹{currentBal.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                      <p className="font-semibold text-slate-800 mb-1">
                        Notice / Verification:
                      </p>
                      <p>
                        Kripya apna hisab milaan karein. Kisi bhi asuvidha ya
                        sawal ke liye kripya dukan par sampark karein.
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: Signature & Stamp */}
                <div className="flex flex-col justify-between items-end text-right h-28">
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">
                      For {storeName}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Authorized Signatory / Mohar
                    </span>
                  </div>

                  <div className="w-44 border-t border-slate-400 pt-1 text-slate-500 font-semibold text-[10px] text-center">
                    Signature & Seal
                  </div>
                </div>
              </div>

              {/* Bottom Note */}
              <div className="pt-4 border-t border-slate-200 mt-4 text-center text-[10px] text-slate-400 font-medium">
                BillSaathi Computerized Statement • Page {page} of {pagination.totalPages} • Printed on{" "}
                {new Date().toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </div>
            </div>
          ) : (
            /* =================================================================== */
            /* THERMAL SLIP FORMAT (80mm) FOR RECEIPT PRINTERS                     */
            /* =================================================================== */
            <div
              ref={receiptRef}
              id="printable-ledger"
              className="thermal-80mm w-full max-w-[340px] bg-[#fffdfa] text-slate-950 p-4 rounded-xl shadow-md border border-amber-200/70 font-mono text-[11px] leading-tight select-text my-2"
              style={{
                fontFamily:
                  "'SF Mono', Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
              }}
            >
              {/* Thermal Header */}
              <div className="text-center pb-2 mb-2 border-b-2 border-dashed border-slate-800">
                <h2 className="text-base font-black uppercase text-slate-950 font-sans">
                  {storeName}
                </h2>
                {storeTagline && (
                  <p className="text-[10px] text-slate-600 font-sans italic">
                    {storeTagline}
                  </p>
                )}
                {storeAddress && (
                  <p className="text-[10px] text-slate-700 mt-0.5">
                    {storeAddress}
                  </p>
                )}
                {storePhone && (
                  <p className="text-[10px] font-bold text-slate-900">
                    Ph: {storePhone}
                  </p>
                )}
                {storeGstin && (
                  <p className="text-[10px] font-bold text-slate-900">
                    GSTIN: {storeGstin}
                  </p>
                )}

                <div className="my-1.5">
                  <span className="inline-block px-2 py-0.5 text-[10px] font-black bg-slate-900 text-white rounded uppercase tracking-wider font-sans">
                    CUSTOMER KHATA STATEMENT
                  </span>
                </div>
              </div>

              {/* Customer Details */}
              <div className="pb-2 mb-2 border-b border-dashed border-slate-400 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Customer:</span>
                  <strong className="text-slate-950 font-sans">
                    {fullCustomer.name}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Phone:</span>
                  <span className="font-bold">{fullCustomer.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Period:</span>
                  <span className="truncate max-w-[170px]">{getPeriodDisplayLabel()}</span>
                </div>
              </div>

              {/* Balance Summary Box */}
              <div className="p-2 bg-slate-100 rounded mb-2 border border-slate-300 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-600 block">
                  Net Outstanding Balance
                </span>
                <p
                  className={`text-base font-black ${
                    isDebtor
                      ? "text-rose-700"
                      : isAdvance
                      ? "text-blue-700"
                      : "text-emerald-700"
                  }`}
                >
                  ₹{Math.abs(currentBal).toFixed(2)}
                  <span className="text-[10px] font-normal ml-1">
                    {isDebtor ? "(Udhar Baaki)" : isAdvance ? "(Advance)" : "(Nil)"}
                  </span>
                </p>
                <div className="flex justify-between text-[10px] text-slate-600 mt-1 pt-1 border-t border-slate-200">
                  <span>Period Debit: ₹{(summary.totalDebit || 0).toFixed(0)}</span>
                  <span>Period Jama: ₹{(summary.totalCredit || 0).toFixed(0)}</span>
                </div>
              </div>

              {/* Mini Transaction List */}
              <div className="pb-2 mb-2 border-b-2 border-dashed border-slate-800">
                <div className="text-[10px] font-bold uppercase mb-1 flex justify-between border-b border-slate-300 pb-0.5">
                  <span>Recent Transactions</span>
                  <span>Amount</span>
                </div>
                <div className="space-y-1.5 text-[10px]">
                  {transactions.slice(0, 15).map((tx) => {
                    const isDebit = tx.type === "DEBIT";
                    return (
                      <div key={tx._id} className="flex justify-between items-start">
                        <div>
                          <div className="font-bold">
                            {new Date(tx.date || tx.createdAt).toLocaleDateString(
                              "en-IN",
                              { day: "2-digit", month: "short" }
                            )}{" "}
                            - {isDebit ? "Udhar (Debit)" : "Jama (Credit)"}
                          </div>
                          {tx.notes && (
                            <div className="text-[9px] text-slate-600 truncate max-w-[170px]">
                              {tx.notes}
                            </div>
                          )}
                        </div>
                        <div
                          className={`font-bold text-right ${
                            isDebit ? "text-rose-700" : "text-emerald-700"
                          }`}
                        >
                          {isDebit ? "+" : "-"}₹{tx.amount.toFixed(2)}
                        </div>
                      </div>
                    );
                  })}
                  {pagination.total > 15 && (
                    <p className="text-[9px] text-center text-slate-500 italic">
                      + {pagination.total - 15} more transactions on A4 copy.
                    </p>
                  )}
                </div>
              </div>

              {/* UPI QR if balance > 0 */}
              {isDebtor && upiId && upiQrUrl && (
                <div className="text-center py-2 border-b border-dashed border-slate-400">
                  <p className="text-[10px] font-bold mb-1">SCAN QR TO PAY:</p>
                  <img
                    src={upiQrUrl}
                    alt="UPI QR"
                    className="w-24 h-24 mx-auto border border-slate-300 p-0.5 rounded"
                  />
                  <p className="text-[10px] font-bold mt-1">UPI: {upiId}</p>
                </div>
              )}

              {/* Thermal Footer */}
              <div className="text-center pt-2 text-[10px] text-slate-600 space-y-0.5">
                <p>Kripya samay par hisab chukta karein.</p>
                <p className="font-bold">Thank you! Visit again. 🙏</p>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* Bottom Actions Bar (Hidden in Print)                                      */}
        {/* ========================================================================= */}
        <div className="no-print p-3 sm:px-6 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 transition shadow-sm"
          >
            <Share2 size={15} />
            <span>Send Statement on WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/25 transition"
          >
            <Printer size={15} />
            <span>
              {isA4
                ? `Print Page ${page} / Save PDF (A4)`
                : "Print Thermal Slip (80mm)"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerLedgerModal;
