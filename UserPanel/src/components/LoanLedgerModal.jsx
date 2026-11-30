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
  Percent,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export const LoanLedgerModal = ({ isOpen, onClose, loan }) => {
  const { shopSettings } = useAuth();
  const [printFormat, setPrintFormat] = useState("a4"); // 'a4' | 'thermal-80'
  const [loading, setLoading] = useState(true);
  const [fullLoan, setFullLoan] = useState(loan);
  const [transactions, setTransactions] = useState([]);

  // Server-safe filters & pagination
  const [period, setPeriod] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [txType, setTxType] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  const receiptRef = useRef(null);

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
      past.setMonth(past.getMonth() - 3);
      return { start: past.toISOString().split("T")[0], end: endStr };
    }
    return { start: "", end: "" };
  };

  const fetchLedgerData = async (
    targetPage = page,
    selectedPeriod = period,
    customStart = startDate,
    customEnd = endDate,
    typeFilter = txType,
    pageLimit = limit
  ) => {
    if (!loan?._id) return;
    setLoading(true);
    try {
      let start = customStart;
      let end = customEnd;

      if (selectedPeriod !== "custom" && selectedPeriod !== "all") {
        const range = getDateRangeForPeriod(selectedPeriod);
        start = range.start;
        end = range.end;
      }

      const params = new URLSearchParams({
        page: targetPage.toString(),
        limit: pageLimit.toString(),
      });

      if (start) params.append("startDate", start);
      if (end) params.append("endDate", end);
      if (typeFilter && typeFilter !== "ALL") params.append("type", typeFilter);

      const res = await api.get(`/loans/${loan._id}?${params.toString()}`);
      if (res.data?.success) {
        setFullLoan(res.data.loan || loan);
        setTransactions(res.data.transactions || []);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
          setPage(res.data.pagination.page);
        }
      }
    } catch (err) {
      console.error("Failed to load loan ledger:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && loan?._id) {
      fetchLedgerData(1, "all", "", "", "ALL", limit);
    }
  }, [isOpen, loan?._id]);

  if (!isOpen || !loan) return null;

  const currentLoan = fullLoan || loan;
  const calc = currentLoan.interestCalc || {
    remainingPrincipal: currentLoan.remainingPrincipal || 0,
    unpaidInterest: 0,
    netPayable: currentLoan.remainingPrincipal || 0,
    elapsedDays: 0,
  };

  const storeName = shopSettings?.storeName || "BillSaathi Finance";
  const upiId = shopSettings?.upiId || "";

  // UPI QR Code URL builder for easy borrower scanning
  const qrUrl = upiId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
        `upi://pay?pa=${upiId}&pn=${encodeURIComponent(storeName)}&am=${Number(
          calc.netPayable || 0
        ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
          `Loan Repayment - ${currentLoan.borrowerName}`
        )}`
      )}`
    : null;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const cleanPhone = (currentLoan.borrowerPhone || "").replace(/\D/g, "");
    const dateStr = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    let msg = `📋 *LOAN STATEMENT (ब्याज ऋण पासबुक विवरण)*\n`;
    msg += `🏢 *${storeName}*\n`;
    msg += `------------------------------------\n`;
    msg += `Namaste *${currentLoan.borrowerName}* ji,\n`;
    msg += `Tarikh: ${dateStr}\n\n`;
    msg += `💵 *Shesh Muldhan (Principal):* ₹${Number(calc.remainingPrincipal).toLocaleString("en-IN")}\n`;
    msg += `📈 *Bana Byaj (Accrued Interest):* ₹${Number(calc.unpaidInterest).toLocaleString("en-IN")} (${calc.elapsedDays || 0} din)\n`;
    msg += `------------------------------------\n`;
    msg += `📊 *KUL BAKI RASHI (TOTAL DUE):* *₹${Number(calc.netPayable).toLocaleString("en-IN")}*\n`;
    msg += `------------------------------------\n`;
    msg += `📉 *Byaj Dar (Rate):* ₹${currentLoan.monthlyRate}% prati mah (सैकड़ा)\n`;
    msg += `📅 *Prarambh Tarikh:* ${new Date(currentLoan.startDate).toLocaleDateString("en-IN")}\n`;
    if (upiId) {
      msg += `📲 UPI ID: ${upiId}\n`;
    }
    msg += `\nKripya hisab dekh kar samay par bhugtan karein.\n`;
    msg += `Dhanyawad! 🙏\n*- ${storeName}*`;
    if (shopSettings?.phone) msg += `\n📞 Sampark: ${shopSettings.phone}`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    if (newPeriod !== "custom") {
      fetchLedgerData(1, newPeriod, "", "", txType, limit);
    }
  };

  const handleCustomDateFilter = () => {
    if (startDate && endDate) {
      fetchLedgerData(1, "custom", startDate, endDate, txType, limit);
    }
  };

  const handlePageChange = (newPage) => {
    fetchLedgerData(newPage, period, startDate, endDate, txType, limit);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn overflow-y-auto">
      {/* Dynamic Print Styles for A4 vs 80mm Thermal */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #loan-ledger-print-area, #loan-ledger-print-area * {
            visibility: visible;
          }
          #loan-ledger-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: ${printFormat === "thermal-80" ? "0" : "12mm"};
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: ${printFormat === "thermal-80" ? "80mm auto" : "A4 portrait"};
            margin: ${printFormat === "thermal-80" ? "2mm" : "8mm"};
          }
        }
      `}</style>

      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-4xl shadow-2xl max-h-[95vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
        {/* Modal Toolbar Header */}
        <div className="p-3 sm:px-5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-white/10 flex-shrink-0 no-print">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400">
              <Percent size={18} />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm flex items-center gap-2">
                <span>Loan Statement (ब्याज खाता पर्ची)</span>
                <span className="text-[11px] font-mono text-purple-300 font-normal">
                  — {currentLoan.borrowerName}
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Format Selector */}
            <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPrintFormat("a4")}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  printFormat === "a4" ? "bg-purple-600 text-white" : "text-white/70 hover:text-white"
                }`}
              >
                A4
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat("thermal-80")}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  printFormat === "thermal-80" ? "bg-purple-600 text-white" : "text-white/70 hover:text-white"
                }`}
              >
                80mm Thermal
              </button>
            </div>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition"
              title="Share statement on WhatsApp (व्हाट्सएप पर पर्ची भेजें)"
            >
              <Share2 size={13} />
              <span className="hidden sm:inline">WhatsApp (शेयर)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="py-1.5 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition"
            >
              <Printer size={13} />
              <span>Print / PDF (प्रिंट)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-3 bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5 text-xs no-print flex-shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mr-1">
              <Filter size={12} />
              Period (अवधि):
            </span>
            {[
              { id: "all", label: "All (सभी)" },
              { id: "30days", label: "30 Days (30 दिन)" },
              { id: "thisMonth", label: "This Month (इस माह)" },
              { id: "3months", label: "3 Months (3 माह)" },
              { id: "custom", label: "Custom (कस्टम)" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePeriodChange(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  period === p.id
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400">Per Page (प्रति पेज):</span>
            <select
              value={limit}
              onChange={(e) => {
                const newLim = Number(e.target.value);
                setLimit(newLim);
                fetchLedgerData(1, period, startDate, endDate, txType, newLim);
              }}
              className="py-1 px-2 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-xs font-mono"
            >
              <option value="15">15</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>
        </div>

        {/* Preview Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-black/30 flex justify-center">
          <div
            id="loan-ledger-print-area"
            ref={receiptRef}
            className={`bg-white text-slate-900 shadow-xl transition-all ${
              printFormat === "thermal-80"
                ? "w-[80mm] max-w-[80mm] p-4 text-[11px] font-mono leading-tight"
                : "w-full max-w-[210mm] min-h-[297mm] p-8 sm:p-10 text-xs font-sans leading-normal"
            }`}
          >
            {/* 1. Header & Shop Branding */}
            <div className="border-b-2 border-slate-900 pb-3 mb-4">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                    {storeName}
                  </h1>
                  {shopSettings?.tagline && (
                    <p className="text-[11px] text-slate-500 font-medium">
                      {shopSettings.tagline}
                    </p>
                  )}
                  {shopSettings?.address && (
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {shopSettings.address}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-600 font-mono">
                    {shopSettings?.phone && `📞 ${shopSettings.phone} `}
                    {shopSettings?.email && `• ✉️ ${shopSettings.email}`}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 bg-purple-100 text-purple-900 font-black text-xs uppercase rounded border border-purple-300">
                    Loan Passbook (ब्याज ऋण पासबुक)
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono mt-1">
                    Date (तारीख): {new Date().toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Borrower Profile & Loan Info */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 text-[11px]">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Borrower Details (ऋणी विवरण)
                </span>
                <p className="font-bold text-sm text-slate-900">{currentLoan.borrowerName}</p>
                <p className="font-mono text-slate-600">Phone (फोन): {currentLoan.borrowerPhone}</p>
                {currentLoan.borrowerAddress && (
                  <p className="text-slate-600">Address (पता): {currentLoan.borrowerAddress}</p>
                )}
                {currentLoan.borrowerAadhar && (
                  <p className="font-mono text-slate-600">Aadhar (आधार): {currentLoan.borrowerAadhar}</p>
                )}
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Loan Terms (ऋण शर्तें)
                </span>
                <p className="font-bold text-slate-800">
                  Rate (ब्याज दर): <span className="text-purple-700">₹{currentLoan.monthlyRate}%</span> pm (प्रति माह सैकड़ा)
                </p>
                <p className="text-slate-600">
                  Type: {currentLoan.interestType === "compound_monthly" ? "Compound (मासिक चक्रवृद्धि)" : "Simple (साधारण ब्याज)"}
                </p>
                <p className="font-mono text-slate-600">
                  Start Date (प्रारंभ): {new Date(currentLoan.startDate).toLocaleDateString("en-IN")}
                </p>
                {currentLoan.securityItem && (
                  <p className="text-amber-800 font-medium">
                    Security (गिरवी): {currentLoan.securityItem} (₹{Number(currentLoan.securityValue || 0).toLocaleString("en-IN")})
                  </p>
                )}
              </div>
            </div>

            {/* 3. Summary Dashboard Strip */}
            <div className="grid grid-cols-3 gap-2 bg-purple-50 border border-purple-200 rounded-lg p-3 mb-4 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">
                  Remaining Principal (शेष मूलधन)
                </span>
                <p className="text-base font-black font-mono text-slate-900">
                  ₹{Number(calc.remainingPrincipal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-purple-700 block">
                  Accrued Interest (बना ब्याज - {calc.elapsedDays} दिन)
                </span>
                <p className="text-base font-black font-mono text-purple-700">
                  ₹{Number(calc.unpaidInterest).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="bg-purple-600 text-white rounded p-1">
                <span className="text-[10px] uppercase font-bold text-purple-200 block">
                  Total Due (कुल देय राशि)
                </span>
                <p className="text-base font-black font-mono text-white">
                  ₹{Number(calc.netPayable).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* 4. Transactions Ledger Table */}
            <div className="mb-4">
              <h4 className="font-bold text-xs uppercase text-slate-600 tracking-wider mb-1.5">
                Transaction Journal (लेन-देन विवरण)
              </h4>
              <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 font-bold uppercase text-slate-700">
                    <th className="p-2 border-r border-slate-300">Date (तारीख)</th>
                    <th className="p-2 border-r border-slate-300">Type (प्रकार)</th>
                    <th className="p-2 border-r border-slate-300">Particulars / Mode (विवरण व माध्यम)</th>
                    <th className="p-2 border-r border-slate-300 text-right">Paid In / Cr (जमा ₹)</th>
                    <th className="p-2 text-right">Principal Bal (शेष मूलधन ₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-4 text-center text-slate-400 font-sans">
                        No transactions found in this period (इस अवधि में कोई लेन-देन नहीं मिला).
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-slate-50">
                        <td className="p-1.5 border-r border-slate-200 font-sans whitespace-nowrap">
                          {new Date(tx.date || tx.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 font-sans font-semibold">
                          {tx.type === "DISBURSEMENT" && <span className="text-blue-700">Loan Disbursed (लोन दिया)</span>}
                          {tx.type === "INTEREST_PAYMENT" && <span className="text-emerald-700">Interest Paid (ब्याज जमा)</span>}
                          {tx.type === "PRINCIPAL_REPAYMENT" && <span className="text-teal-700">Principal Repaid (मूलधन वापसी)</span>}
                          {tx.type === "FULL_SETTLEMENT" && <span className="text-purple-700 font-bold">Full Settlement (पूर्ण चुकता)</span>}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 font-sans text-[9px] text-slate-600">
                          {tx.notes || tx.paymentMethod}
                          {tx.referenceNumber && ` (Ref: ${tx.referenceNumber})`}
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-right font-bold text-emerald-700">
                          {tx.type !== "DISBURSEMENT" ? `₹${Number(tx.amount).toFixed(2)}` : "-"}
                        </td>
                        <td className="p-1.5 text-right font-bold text-slate-900">
                          ₹{Number(tx.remainingPrincipalAfter).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* 5. UPI QR Code & Payment Instructions */}
            {qrUrl && (
              <div className="flex items-center justify-between p-3 border border-slate-300 rounded-lg bg-slate-50 mb-4">
                <div className="text-[11px]">
                  <p className="font-bold text-slate-900">Instant Online Payment (तुरंत ऑनलाइन भुगतान - Scan & Pay)</p>
                  <p className="text-slate-600">Scan QR with GPay, PhonePe, Paytm or any UPI app (किसी भी UPI ऐप से स्कैन करें):</p>
                  <p className="font-mono text-purple-700 font-bold mt-0.5">UPI ID: {upiId}</p>
                </div>
                <img src={qrUrl} alt="UPI QR" className="w-16 h-16 border border-slate-300 rounded p-1 bg-white" />
              </div>
            )}

            {/* 6. Footer Signatures & Terms */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 text-center text-[11px]">
              <div>
                <div className="h-10"></div>
                <p className="border-t border-slate-300 pt-1 font-bold text-slate-700 inline-block px-4">
                  Borrower Signature (ऋणी के हस्ताक्षर)
                </p>
              </div>
              <div>
                <div className="h-10"></div>
                <p className="border-t border-slate-300 pt-1 font-bold text-slate-700 inline-block px-4">
                  Authorized Signatory (दुकानदार / प्राधिकृत हस्ताक्षर)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer / Page Switcher */}
        <div className="p-3 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs no-print flex-shrink-0">
          <div className="text-slate-500 text-[11px]">
            {pagination.total > 0 ? (
              <span>
                Total <strong>{pagination.total}</strong> transactions (पेज <strong>{page}</strong> /{" "}
                {pagination.totalPages})
              </span>
            ) : (
              <span>0 Transactions (0 लेन-देन)</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrev || loading}
              onClick={() => handlePageChange(page - 1)}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 disabled:opacity-40"
            >
              Prev (पिछला)
            </button>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
              {page} / {pagination.totalPages || 1}
            </span>
            <button
              type="button"
              disabled={!pagination.hasNext || loading}
              onClick={() => handlePageChange(page + 1)}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 disabled:opacity-40"
            >
              Next (अगला)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary py-1 px-3 ml-2 text-xs"
            >
              Close (बंद करें)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanLedgerModal;
