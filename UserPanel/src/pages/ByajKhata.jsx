import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Percent,
  Search,
  Plus,
  IndianRupee,
  Users,
  AlertCircle,
  CheckCircle2,
  Phone,
  MessageCircle,
  FileText,
  RotateCcw,
  Edit2,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Building,
  Calendar,
  Printer,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Clock,
  PhoneCall,
  Shield,
  Coins,
  Receipt,
  BookOpen,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import LoanLedgerModal from "../components/LoanLedgerModal";

export const ByajKhata = () => {
  const { alert } = useAlert();
  const { shopSettings, user } = useAuth();

  // Data & Pagination
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(15);

  // Overview Stats
  const [stats, setStats] = useState({
    totalPrincipalDisbursed: 0,
    totalActivePrincipal: 0,
    totalInterestCollected: 0,
    activeLoansCount: 0,
    settledLoansCount: 0,
    todayFollowUpCount: 0,
    totalBorrowers: 0,
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // 'all' | 'active' | 'today_due' | 'settled'
  const searchTimeoutRef = useRef(null);

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);

  const [isRepayModalOpen, setIsRepayModalOpen] = useState(false);
  const [repayLoan, setRepayLoan] = useState(null);

  const [isPassbookModalOpen, setIsPassbookModalOpen] = useState(false);
  const [passbookLoan, setPassbookLoan] = useState(null);
  const [passbookTransactions, setPassbookTransactions] = useState([]);
  const [loadingPassbook, setLoadingPassbook] = useState(false);
  const [passbookPage, setPassbookPage] = useState(1);
  const [passbookPagination, setPassbookPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpLoan, setFollowUpLoan] = useState(null);
  const [followUpForm, setFollowUpForm] = useState({
    callStatus: "Promised to Pay",
    promiseDate: "",
    promisedAmount: "",
    notes: "",
  });

  const [clearLoanTarget, setClearLoanTarget] = useState(null);
  const [clearingLoan, setClearingLoan] = useState(false);

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printLoan, setPrintLoan] = useState(null);

  // Floating Toast Receipt state (Safety fallback for popup blockers)
  const [lastRepayReceipt, setLastRepayReceipt] = useState(null);

  // Submitting loaders
  const [submitting, setSubmitting] = useState(false);
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);

  // Form State: Add/Edit Loan
  const [loanForm, setLoanForm] = useState({
    borrowerName: "",
    borrowerPhone: "",
    borrowerEmail: "",
    borrowerAddress: "",
    borrowerAadhar: "",
    principalAmount: "",
    monthlyRate: "2.0",
    interestType: "simple",
    startDate: new Date().toISOString().split("T")[0],
    securityItem: "",
    securityValue: "0",
    paymentMethod: "Cash",
    referenceNumber: "",
    notes: "",
    sendWhatsAppAgreement: true,
  });

  // Form State: Repayment (Jama Entry)
  const [repayForm, setRepayForm] = useState({
    amount: "",
    repaymentType: "INTEREST_ONLY", // INTEREST_ONLY | PRINCIPAL_ONLY | FULL_SETTLEMENT | CUSTOM
    interestPortion: "",
    principalPortion: "",
    paymentMethod: "Cash",
    referenceNumber: "",
    notes: "",
    sendWhatsAppReceipt: true,
  });

  /**
   * Fetch Loans List & Overview Stats from API
   */
  const fetchLoans = useCallback(
    async (pageToLoad = page, searchVal = searchQuery, filterVal = activeFilter) => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          page: pageToLoad.toString(),
          limit: limit.toString(),
          filter: filterVal,
        });

        if (searchVal && searchVal.trim()) {
          params.append("search", searchVal.trim());
        }

        const res = await api.get(`/loans?${params.toString()}`);
        if (res.data?.success) {
          setLoans(res.data.loans || []);
          if (res.data.pagination) {
            setPage(res.data.pagination.page);
            setTotalPages(res.data.pagination.totalPages);
            setTotalCount(res.data.pagination.total);
          }
          if (res.data.stats) {
            setStats(res.data.stats);
          }
        }
      } catch (err) {
        console.error("Fetch loans error:", err);
        alert.error(err.response?.data?.message || "Could not load Byaj Khata");
      } finally {
        setLoading(false);
      }
    },
    [page, searchQuery, activeFilter, limit, alert]
  );

  useEffect(() => {
    fetchLoans(1, searchQuery, activeFilter);
  }, []);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setPage(1);
      fetchLoans(1, val, activeFilter);
    }, 350);
  };

  const handleFilterChange = (filterVal) => {
    setActiveFilter(filterVal);
    setPage(1);
    fetchLoans(1, searchQuery, filterVal);
  };

  /**
   * WhatsApp Notification 1: Loan Agreement / Disbursed
   */
  const handleSendLoanAgreementWhatsApp = (loanObj) => {
    if (!loanObj?.borrowerPhone) return;
    const cleanPhone = loanObj.borrowerPhone.replace(/\D/g, "");
    const storeName = shopSettings?.storeName || "BillSaathi Finance";
    const shopPhone = shopSettings?.phone || "";

    let msg = `🤝 *LOAN SWEEKRITI (ऋण स्वीकृति पर्ची)*\n`;
    msg += `🏢 *${storeName}*\n`;
    msg += `------------------------------------\n`;
    msg += `Namaste *${loanObj.borrowerName}* ji,\n\n`;
    msg += `Aapke naam par safaltapoorvak loan darj kiya gaya hai:\n\n`;
    msg += `💵 *Muldhan (Principal):* ₹${Number(loanObj.principalAmount).toLocaleString("en-IN")}\n`;
    msg += `📈 *Byaj Dar (Rate):* ₹${loanObj.monthlyRate}% prati mah (सैकड़ा)\n`;
    msg += `📅 *Prarambh Tarikh (Start Date):* ${new Date(loanObj.startDate).toLocaleDateString("en-IN")}\n`;
    msg += `📊 *Prakar (Type):* ${
      loanObj.interestType === "compound_monthly"
        ? "Chakravriddhi Byaj (Compound Monthly)"
        : "Sadharan Byaj (Simple Interest)"
    }\n`;
    if (loanObj.securityItem) {
      msg += `🔒 *Girvi/Security:* ${loanObj.securityItem}\n`;
    }
    msg += `------------------------------------\n`;
    msg += `Kripya samay par byaj bhugtan karke sahyog karein.\n\n`;
    msg += `Dhanyawad! 🙏\n*- ${storeName}*`;
    if (shopPhone) msg += `\n📞 Sampark: ${shopPhone}`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  /**
   * WhatsApp Notification 2: Repayment Receipt (Interest / Principal)
   */
  const handleSendRepaymentWhatsApp = (
    borrower,
    amountPaid,
    repaymentType,
    principalRemaining,
    unpaidInterest,
    netPayable,
    method = "Cash",
    refNo = "",
    date = new Date()
  ) => {
    if (!borrower?.borrowerPhone && !borrower?.phone) return;
    const phone = borrower.borrowerPhone || borrower.phone;
    const cleanPhone = phone.replace(/\D/g, "");
    const storeName = shopSettings?.storeName || "BillSaathi Finance";
    const shopPhone = shopSettings?.phone || "";
    const isZero = Number(netPayable || 0) <= 0.01;

    const d = new Date(date || Date.now());
    const dateStr = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const timeStr = d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    let typeLabel = "ब्याज भुगतान (Interest Paid)";
    if (repaymentType === "PRINCIPAL_ONLY") typeLabel = "मूलधन वापसी (Principal Repayment)";
    if (repaymentType === "FULL_SETTLEMENT") typeLabel = "पूर्ण चुकता (Full Settlement)";

    let msg = `🧾 *BHUGTAN RASEED (ऋण भुगतान रसीद)*\n`;
    msg += `🏢 *${storeName}*\n`;
    msg += `------------------------------------\n`;
    msg += `Namaste *${borrower.borrowerName || borrower.name}* ji,\n\n`;
    msg += `Aapka loan bhugtan safaltapoorvak prapt ho gaya hai:\n\n`;
    msg += `💵 *Jama Rashi (Paid):* ₹${Number(amountPaid).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
    })}\n`;
    msg += `🏷️ *Mad (Type):* ${typeLabel}\n`;
    msg += `💳 *Madhyam (Mode):* ${method}${refNo ? ` (Ref: ${refNo})` : ""}\n`;
    msg += `📅 *Tarikh v Samay:* ${dateStr}, ${timeStr}\n`;
    msg += `------------------------------------\n`;
    if (isZero) {
      msg += `🎉 *Badhai ho! Aapka poora loan hisab chukta ho gaya hai.*\n`;
      msg += `✅ *Abhi Baki Rashi (Balance):* *₹0.00*\n`;
    } else {
      msg += `💵 *Shesh Muldhan (Remaining Principal):* ₹${Number(principalRemaining || 0).toLocaleString("en-IN")}\n`;
      msg += `⏳ *Shesh Byaj (Accrued Interest):* ₹${Number(unpaidInterest || 0).toLocaleString("en-IN")}\n`;
      msg += `📊 *KUL BAKI RASHI (TOTAL DUE):* *₹${Number(netPayable || 0).toLocaleString("en-IN")}*\n`;
    }
    msg += `------------------------------------\n`;
    msg += `Kripya bhavishya ke record ke liye ise sambhal kar rakhein.\n\n`;
    msg += `Dhanyawad! 🙏\n*- ${storeName}*`;
    if (shopPhone) msg += `\n📞 Sampark: ${shopPhone}`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  /**
   * WhatsApp Notification 3: 1-Click Status & Due Reminder
   */
  const handleSendReminderWhatsApp = (loanObj) => {
    if (!loanObj?.borrowerPhone) return;
    const cleanPhone = loanObj.borrowerPhone.replace(/\D/g, "");
    const storeName = shopSettings?.storeName || "BillSaathi Finance";
    const shopPhone = shopSettings?.phone || "";
    const calc = loanObj.interestCalc || {};

    let msg = `🔔 *LOAN BHUGTAN REMINDER (ब्याज तकादा)*\n`;
    msg += `🏢 *${storeName}*\n`;
    msg += `------------------------------------\n`;
    msg += `Namaste *${loanObj.borrowerName}* ji,\n\n`;
    msg += `Aapke loan khata me nimn anusar rashi pending hai:\n\n`;
    msg += `💵 *Muldhan (Principal):* ₹${Number(
      calc.remainingPrincipal || loanObj.remainingPrincipal
    ).toLocaleString("en-IN")}\n`;
    msg += `⏳ *Bana Byaj (${calc.elapsedDays || 0} din):* ₹${Number(
      calc.unpaidInterest || 0
    ).toLocaleString("en-IN")}\n`;
    msg += `------------------------------------\n`;
    msg += `📊 *KUL DEY RASHI (TOTAL DUE):* *₹${Number(calc.netPayable || 0).toLocaleString("en-IN")}*\n`;
    msg += `------------------------------------\n`;
    if (shopSettings?.upiId) msg += `📲 UPI ID: ${shopSettings.upiId}\n`;
    msg += `Kripya samay par bhugtan karke sahyog karein.\n\n`;
    msg += `Dhanyawad! 🙏\n*- ${storeName}*`;
    if (shopPhone) msg += `\n📞 Sampark: ${shopPhone}`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  /**
   * Save Loan (Create or Update)
   */
  const handleSaveLoan = async (e) => {
    e.preventDefault();
    if (!loanForm.borrowerName.trim()) {
      alert.warning("Please enter borrower name (ऋणी का नाम दर्ज करें)");
      return;
    }
    const cleanPhone = loanForm.borrowerPhone.trim().replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      alert.warning("Please enter a valid 10-digit mobile number (10 अंकों का मोबाइल नंबर डालें)");
      return;
    }
    const principal = Number(loanForm.principalAmount);
    if (!editingLoan && (!principal || principal <= 0)) {
      alert.warning("Please enter a valid principal amount (मान्य मूलधन राशि दर्ज करें)");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        borrowerName: loanForm.borrowerName.trim(),
        borrowerPhone: cleanPhone,
        borrowerEmail: loanForm.borrowerEmail.trim(),
        borrowerAddress: loanForm.borrowerAddress.trim(),
        borrowerAadhar: loanForm.borrowerAadhar.trim(),
        monthlyRate: Number(loanForm.monthlyRate) || 2.0,
        securityItem: loanForm.securityItem.trim(),
        securityValue: Number(loanForm.securityValue) || 0,
        notes: loanForm.notes.trim(),
      };

      if (editingLoan) {
        const res = await api.put(`/loans/${editingLoan._id}`, payload);
        alert.success(res.data?.message || "Loan details updated successfully (लोन खाता अपडेट हो गया)!");
      } else {
        payload.principalAmount = principal;
        payload.interestType = loanForm.interestType;
        payload.startDate = loanForm.startDate;
        payload.paymentMethod = loanForm.paymentMethod;
        payload.referenceNumber = loanForm.referenceNumber.trim();

        const res = await api.post("/loans", payload);
        alert.success(res.data?.message || "New loan disbursed successfully (नया लोन दर्ज हो गया)!");

        if (loanForm.sendWhatsAppAgreement && res.data?.loan) {
          handleSendLoanAgreementWhatsApp(res.data.loan);
        }
      }

      setIsAddEditModalOpen(false);
      setEditingLoan(null);
      fetchLoans(1, searchQuery, activeFilter);
    } catch (err) {
      console.error("Save loan error:", err);
      alert.error(err.response?.data?.message || "Failed to save loan (लोन सेव नहीं हो सका)");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Open Repayment Modal
   */
  const handleOpenRepay = (loanObj) => {
    setRepayLoan(loanObj);
    const calc = loanObj.interestCalc || {};
    const unpaidInt = calc.unpaidInterest || 0;

    // Default to Interest Only if there is interest due, otherwise Full Settlement
    const defaultType = unpaidInt > 0 ? "INTEREST_ONLY" : "FULL_SETTLEMENT";
    const defaultAmt = unpaidInt > 0 ? unpaidInt : calc.netPayable || loanObj.remainingPrincipal;

    setRepayForm({
      amount: defaultAmt > 0 ? defaultAmt.toFixed(2) : "",
      repaymentType: defaultType,
      interestPortion: unpaidInt.toFixed(2),
      principalPortion: "0",
      paymentMethod: "Cash",
      referenceNumber: "",
      notes: "",
      sendWhatsAppReceipt: true,
    });
    setIsRepayModalOpen(true);
  };

  /**
   * Submit Repayment
   */
  const handleRecordRepayment = async (e) => {
    e.preventDefault();
    const amountVal = Number(repayForm.amount);
    if (!amountVal || amountVal <= 0) {
      alert.warning("Please enter a valid repayment amount (मान्य जमा राशि दर्ज करें)");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post(`/loans/${repayLoan._id}/repayment`, {
        amount: amountVal,
        repaymentType: repayForm.repaymentType,
        interestPortion: Number(repayForm.interestPortion) || 0,
        principalPortion: Number(repayForm.principalPortion) || 0,
        paymentMethod: repayForm.paymentMethod,
        referenceNumber: repayForm.referenceNumber.trim(),
        notes: repayForm.notes.trim(),
      });

      const updatedLoan = res.data?.loan || repayLoan;
      const calc = updatedLoan.interestCalc || {};

      const receiptData = {
        loan: updatedLoan,
        amountPaid: amountVal,
        repaymentType: repayForm.repaymentType,
        remainingPrincipal: calc.remainingPrincipal || updatedLoan.remainingPrincipal,
        unpaidInterest: calc.unpaidInterest || 0,
        netPayable: calc.netPayable || 0,
        paymentMethod: repayForm.paymentMethod,
        referenceNumber: repayForm.referenceNumber.trim(),
        date: new Date(),
      };
      setLastRepayReceipt(receiptData);

      if (repayForm.sendWhatsAppReceipt && updatedLoan.borrowerPhone) {
        handleSendRepaymentWhatsApp(
          updatedLoan,
          amountVal,
          repayForm.repaymentType,
          calc.remainingPrincipal,
          calc.unpaidInterest,
          calc.netPayable,
          repayForm.paymentMethod,
          repayForm.referenceNumber.trim(),
          new Date()
        );
      }

      alert.success(res.data?.message || `Repayment of ₹${amountVal.toFixed(2)} recorded (जमा सफल)!`);
      setIsRepayModalOpen(false);

      fetchLoans(page, searchQuery, activeFilter);
      if (isPassbookModalOpen && passbookLoan?._id === repayLoan._id) {
        handleOpenPassbook(updatedLoan);
      }
    } catch (err) {
      console.error("Record repayment error:", err);
      alert.error(err.response?.data?.message || "Failed to record repayment (जमा दर्ज नहीं हो सका)");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Fetch paginated passbook transactions (10 items per page)
   */
  const fetchPassbookPage = async (loanId, pageNum = 1) => {
    setLoadingPassbook(true);
    try {
      const res = await api.get(`/loans/${loanId}?page=${pageNum}&limit=10`);
      if (res.data?.success) {
        setPassbookLoan(res.data.loan);
        setPassbookTransactions(res.data.transactions || []);
        setPassbookPagination(
          res.data.pagination || {
            page: pageNum,
            limit: 10,
            total: res.data.transactions?.length || 0,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          }
        );
        setPassbookPage(pageNum);
      }
    } catch (err) {
      console.error("Fetch passbook error:", err);
      alert.error(err.response?.data?.message || "Could not load loan passbook (पासबुक लोड नहीं हो सकी)");
    } finally {
      setLoadingPassbook(false);
    }
  };

  const handleOpenPassbook = (loanObj) => {
    setPassbookLoan(loanObj);
    setPassbookTransactions([]);
    setIsPassbookModalOpen(true);
    fetchPassbookPage(loanObj._id, 1);
  };

  /**
   * Call & Follow-up Log
   */
  const handleInitiateCall = (loanObj) => {
    if (!loanObj?.borrowerPhone) {
      alert.warning("No phone number available for this borrower (फ़ोन नंबर उपलब्ध नहीं है)");
      return;
    }
    const cleanPhone = loanObj.borrowerPhone.replace(/\D/g, "");
    setFollowUpLoan(loanObj);
    setFollowUpForm({
      callStatus: "Promised to Pay",
      promiseDate: "",
      promisedAmount: "",
      notes: "",
    });
    setIsFollowUpModalOpen(true);
    window.location.href = `tel:${cleanPhone}`;
  };

  const handleSubmitFollowUp = async (e) => {
    e.preventDefault();
    try {
      setSubmittingFollowUp(true);
      const res = await api.post(`/loans/${followUpLoan._id}/follow-up`, {
        callStatus: followUpForm.callStatus,
        promiseDate: followUpForm.promiseDate || null,
        promisedAmount: Number(followUpForm.promisedAmount) || 0,
        notes: followUpForm.notes.trim(),
      });
      alert.success(res.data?.message || "Follow-up note recorded (तकादा रिकॉर्ड सेव हुआ)!");
      setIsFollowUpModalOpen(false);
      fetchLoans(page, searchQuery, activeFilter);
    } catch (err) {
      console.error("Follow up error:", err);
      alert.error(err.response?.data?.message || "Failed to save follow-up (तकादा सेव नहीं हो सका)");
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  /**
   * Clear Settled Ledger
   */
  const handlePromptClearLedger = (loanObj) => {
    const calc = loanObj.interestCalc || {};
    const due = calc.netPayable !== undefined ? calc.netPayable : loanObj.remainingPrincipal;
    if (due > 0.01) {
      alert.warning(
        `Balance is ₹${Number(due).toFixed(2)}. Ledger can only be cleared when balance is ₹0.00 (बकाया ₹0 होने पर ही खाता साफ हो सकता है).`
      );
      return;
    }
    setClearLoanTarget(loanObj);
  };

  const handleConfirmClearLedger = async () => {
    if (!clearLoanTarget) return;
    try {
      setClearingLoan(true);
      const res = await api.post(`/loans/${clearLoanTarget._id}/clear-ledger`);
      alert.success(res.data?.message || "Old transaction records cleared safely (पुराने रिकॉर्ड साफ हो गए)!");
      setClearLoanTarget(null);
      if (isPassbookModalOpen && passbookLoan?._id === clearLoanTarget._id) {
        setIsPassbookModalOpen(false);
      }
      fetchLoans(page, searchQuery, activeFilter);
    } catch (err) {
      console.error("Clear ledger error:", err);
      alert.error(err.response?.data?.message || "Failed to clear ledger (खाता साफ नहीं हो सका)");
    } finally {
      setClearingLoan(false);
    }
  };

  /**
   * Delete Loan Account
   */
  const handleDeleteLoan = async (loanObj) => {
    const calc = loanObj.interestCalc || {};
    const due = calc.netPayable !== undefined ? calc.netPayable : loanObj.remainingPrincipal;
    if (due > 0.01) {
      alert.warning(
        `Cannot delete loan with outstanding balance of ₹${Number(due).toFixed(2)} (बकाया रहते डिलीट नहीं कर सकते).`
      );
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to permanently delete the loan account for "${loanObj.borrowerName}"? (क्या आप "${loanObj.borrowerName}" का लोन खाता हमेशा के लिए हटाना चाहते हैं?)`
      )
    ) {
      return;
    }

    try {
      const res = await api.delete(`/loans/${loanObj._id}`);
      alert.success(res.data?.message || "Loan account deleted (लोन खाता हटा दिया गया)!");
      fetchLoans(page, searchQuery, activeFilter);
    } catch (err) {
      console.error("Delete loan error:", err);
      alert.error(err.response?.data?.message || "Failed to delete loan (लोन डिलीट नहीं हो सका)");
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* 1. Header & Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/20">
            <Percent size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Byaj / Loan Khata</span>
              <span className="text-base sm:text-lg font-normal text-purple-600 dark:text-purple-400">
                (ब्याज एवं ऋण खाता)
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage loans, monthly interest (सैकड़ा), WhatsApp receipts & passbook (ऋण, ब्याज हिसाब व व्हाट्सएप रसीद)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingLoan(null);
            setLoanForm({
              borrowerName: "",
              borrowerPhone: "",
              borrowerEmail: "",
              borrowerAddress: "",
              borrowerAadhar: "",
              principalAmount: "",
              monthlyRate: "2.0",
              interestType: "simple",
              startDate: new Date().toISOString().split("T")[0],
              securityItem: "",
              securityValue: "0",
              paymentMethod: "Cash",
              referenceNumber: "",
              notes: "",
              sendWhatsAppAgreement: true,
            });
            setIsAddEditModalOpen(true);
          }}
          className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-600/20 bg-purple-600 hover:bg-purple-700"
        >
          <Plus size={16} />
          <span>+ Disburse Loan (+ नया लोन दें)</span>
        </button>
      </div>

      {/* 2. Overview Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {/* Card 1: Active Principal */}
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Active Principal (सक्रिय मूलधन)
            </span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <IndianRupee size={15} />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-xl sm:text-2xl font-black font-mono text-purple-700 dark:text-purple-400">
              ₹{stats.totalActivePrincipal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Total Disbursed (कुल दिया गया): ₹{stats.totalPrincipalDisbursed.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Card 2: Interest Collected */}
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Interest Earned (कुल प्राप्त ब्याज)
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={15} />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              ₹{stats.totalInterestCollected.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              ✓ Interest Income (ब्याज कमाई प्राप्त)
            </p>
          </div>
        </div>

        {/* Card 3: Active Borrowers */}
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Active Loans (सक्रिय ऋणी)
            </span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users size={15} />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
              {stats.activeLoansCount}{" "}
              <span className="text-xs font-normal text-slate-400">Borrowers (ऋणी)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Settled Accounts (पूर्ण चुकता): {stats.settledLoansCount}
            </p>
          </div>
        </div>

        {/* Card 4: Today's Due / Follow-ups */}
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Today's Due (आज का तकादा)
            </span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Clock size={15} />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-xl sm:text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
              {stats.todayFollowUpCount}{" "}
              <span className="text-xs font-normal text-slate-400">Accounts (खाते)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Follow-up & Calls (कॉल व तकादा)
            </p>
          </div>
        </div>
      </div>

      {/* 3. Search Bar & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-obsidian-900 p-3 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by Name or Mobile (नाम या मोबाइल से खोजें)..."
            className="input pl-9 text-xs py-2"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                fetchLoans(1, "", activeFilter);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Accounts (सभी)", count: stats.totalBorrowers },
            { id: "active", label: "Active Loans (सक्रिय)", count: stats.activeLoansCount },
            { id: "today_due", label: "🔥 Today's Due (तकादा)", count: stats.todayFollowUpCount },
            { id: "settled", label: "✓ Settled (पूर्ण चुकता)", count: stats.settledLoansCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`py-1.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeFilter === tab.id
                  ? "bg-purple-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    activeFilter === tab.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Loans Directory Table */}
      <div className="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Borrower (ऋणी विवरण)</th>
                <th className="py-3 px-3">Principal (मूलधन)</th>
                <th className="py-3 px-3">Interest Rate (ब्याज दर)</th>
                <th className="py-3 px-3">Accrued Interest (बना ब्याज)</th>
                <th className="py-3 px-3">Total Due (कुल बाकी)</th>
                <th className="py-3 px-3">Status / Due (स्थिति / तकादा)</th>
                <th className="py-3 px-4 text-right">Actions (त्वरित एक्शन)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <RotateCcw className="animate-spin inline-block mr-2" size={16} />
                    Loading Byaj Khata (ब्याज खाता लोड हो रहा है)...
                  </td>
                </tr>
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No loan accounts found (कोई लोन खाता नहीं मिला। नया लोन देने के लिए ऊपर बटन दबाएँ).
                  </td>
                </tr>
              ) : (
                loans.map((loanObj) => {
                  const calc = loanObj.interestCalc || {};
                  const isSettled = loanObj.status === "settled" || (calc.netPayable || 0) <= 0.01;

                  return (
                    <tr
                      key={loanObj._id}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition"
                    >
                      {/* Borrower Name & Contact */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {loanObj.borrowerName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {loanObj.borrowerPhone}
                        </div>
                        {loanObj.securityItem && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                            <Shield size={10} />
                            <span>Security (गिरवी): {loanObj.securityItem}</span>
                          </div>
                        )}
                      </td>

                      {/* Principal & Start Date */}
                      <td className="py-3 px-3 font-mono">
                        <div className="font-bold text-slate-900 dark:text-white text-xs">
                          ₹{Number(loanObj.remainingPrincipal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          {new Date(loanObj.startDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </td>

                      {/* Interest Rate */}
                      <td className="py-3 px-3">
                        <span className="font-bold font-mono text-purple-700 dark:text-purple-400 text-xs">
                          ₹{loanObj.monthlyRate}%
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">
                          % pm (सैकड़ा)
                        </span>
                      </td>

                      {/* Accrued Interest */}
                      <td className="py-3 px-3 font-mono">
                        <div className="font-bold text-amber-700 dark:text-amber-400 text-xs">
                          ₹{Number(calc.unpaidInterest || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          {calc.elapsedDays || 0} days ({calc.elapsedDays || 0} दिन)
                        </div>
                      </td>

                      {/* Total Net Due */}
                      <td className="py-3 px-3 font-mono">
                        <div
                          className={`font-black text-sm ${
                            isSettled
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          ₹{Number(calc.netPayable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          {isSettled ? "Settled (पूर्ण चुकता)" : "Principal + Int (मूल+ब्याज)"}
                        </div>
                      </td>

                      {/* Follow-up / Status Badge */}
                      <td className="py-3 px-3">
                        {isSettled ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[10px] text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                            <CheckCircle2 size={11} />
                            <span>Settled (चुकता)</span>
                          </span>
                        ) : loanObj.lastFollowUp?.promiseDate ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[10px] text-blue-700 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-500/20">
                            <Clock size={11} />
                            <span>
                              Promise:{" "}
                              {new Date(loanObj.lastFollowUp.promiseDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-[10px] text-purple-700 bg-purple-50 dark:bg-purple-500/10 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-500/20">
                            <span>Active (सक्रिय)</span>
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Receive Repayment Button */}
                          {!isSettled && (
                            <button
                              type="button"
                              onClick={() => handleOpenRepay(loanObj)}
                              className="py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm transition"
                              title="Receive Repayment (किस्त या ब्याज जमा करें)"
                            >
                              <Coins size={12} />
                              <span>+ Repay (+ जमा)</span>
                            </button>
                          )}

                          {/* Passbook Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenPassbook(loanObj)}
                            className="py-1 px-2 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-500/10 dark:hover:bg-purple-500/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20 font-bold text-[11px] flex items-center gap-1 transition"
                            title="Loan Passbook & Statement (ऋण पासबुक व इतिहास)"
                          >
                            <BookOpen size={12} />
                            <span>Passbook (पासबुक)</span>
                          </button>

                          {/* Call Button */}
                          <button
                            type="button"
                            onClick={() => handleInitiateCall(loanObj)}
                            className="py-1 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20 font-bold text-[11px] flex items-center gap-1 transition"
                            title="Call & Log Follow-up (कॉल करें व तकादा दर्ज करें)"
                          >
                            <PhoneCall size={12} />
                            <span>Call (कॉल)</span>
                          </button>

                          {/* WhatsApp Reminder Button */}
                          {!isSettled && (
                            <button
                              type="button"
                              onClick={() => handleSendReminderWhatsApp(loanObj)}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 transition"
                              title="Send WhatsApp Reminder (WhatsApp पर ब्याज तकादा भेजें)"
                            >
                              <MessageCircle size={14} />
                            </button>
                          )}

                          {/* Print Statement */}
                          <button
                            type="button"
                            onClick={() => {
                              setPrintLoan(loanObj);
                              setIsPrintModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10 transition"
                            title="Print Statement (खाता पर्ची प्रिंट करें)"
                          >
                            <Printer size={13} />
                          </button>

                          {/* Clear Record (If settled) */}
                          {isSettled && (
                            <button
                              type="button"
                              onClick={() => handlePromptClearLedger(loanObj)}
                              className="p-1.5 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                              title="Clear Old Records (बैलेंस ₹0 है: पुराना लेन-देन साफ करें)"
                            >
                              <RotateCcw size={13} />
                            </button>
                          )}

                          {/* Delete Loan (If settled) */}
                          <button
                            type="button"
                            onClick={() => handleDeleteLoan(loanObj)}
                            disabled={!isSettled}
                            className={`p-1.5 rounded-lg transition ${
                              !isSettled
                                ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                                : "text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                            }`}
                            title={
                              !isSettled
                                ? "Cannot delete while balance is due (बकाया रहते डिलीट नहीं कर सकते)"
                                : "Delete Loan (लोन हटाएं)"
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs bg-slate-50 dark:bg-white/[0.02]">
            <span className="text-slate-500">
              Page (पेज) <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} Accounts / खाते)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => fetchLoans(page - 1, searchQuery, activeFilter)}
                className="btn-secondary py-1 px-2.5 text-xs disabled:opacity-40"
              >
                Prev (पिछला)
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => fetchLoans(page + 1, searchQuery, activeFilter)}
                className="btn-secondary py-1 px-2.5 text-xs disabled:opacity-40"
              >
                Next (अगला)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / DISBURSE NEW LOAN (नया लोन दर्ज करें)                         */}
      {/* ========================================================================= */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
            <div className="p-4 bg-gradient-to-r from-purple-700 to-indigo-800 text-white flex items-center justify-between border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Percent size={20} />
                <div>
                  <h3 className="font-bold text-sm">
                    {editingLoan
                      ? "Edit Loan Account (लोन खाता एडिट करें)"
                      : "+ Disburse New Loan (+ नया ब्याज लोन दें)"}
                  </h3>
                  <p className="text-[11px] text-purple-200">
                    Enter borrower details, principal & monthly interest rate (ऋणी विवरण व ब्याज दर)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveLoan} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Borrower Name (ऋणी का नाम) *
                    </label>
                    <input
                      type="text"
                      required
                      value={loanForm.borrowerName}
                      onChange={(e) => setLoanForm({ ...loanForm, borrowerName: e.target.value })}
                      placeholder="e.g. Ramesh Kumar (उदा. रमेश कुमार)"
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mobile Number (मोबाइल नंबर - WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength="10"
                      value={loanForm.borrowerPhone}
                      onChange={(e) => setLoanForm({ ...loanForm, borrowerPhone: e.target.value })}
                      placeholder="98XXXXXXXX"
                      className="input font-mono"
                    />
                  </div>
                </div>

                {!editingLoan && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-purple-50 dark:bg-purple-500/10 p-3 rounded-xl border border-purple-200 dark:border-purple-500/20">
                    <div>
                      <label className="block font-semibold text-purple-900 dark:text-purple-300 mb-1">
                        Principal Amount (मूलधन राशि ₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={loanForm.principalAmount}
                        onChange={(e) => setLoanForm({ ...loanForm, principalAmount: e.target.value })}
                        placeholder="e.g. 50000"
                        className="input font-mono font-bold text-base text-purple-700"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-purple-900 dark:text-purple-300 mb-1">
                        Monthly Interest Rate (मासिक ब्याज दर - % सैकड़ा) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          required
                          value={loanForm.monthlyRate}
                          onChange={(e) => setLoanForm({ ...loanForm, monthlyRate: e.target.value })}
                          placeholder="e.g. 2.0"
                          className="input font-mono font-bold"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                          % pm
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Interest Type (ब्याज का प्रकार)
                    </label>
                    <select
                      value={loanForm.interestType}
                      onChange={(e) => setLoanForm({ ...loanForm, interestType: e.target.value })}
                      className="input font-medium"
                    >
                      <option value="simple">Simple Interest (साधारण ब्याज - माहवार)</option>
                      <option value="compound_monthly">Compound Interest (मासिक चक्रवृद्धि)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Disbursal Date (ऋण प्रारंभ तारीख)
                    </label>
                    <input
                      type="date"
                      value={loanForm.startDate}
                      onChange={(e) => setLoanForm({ ...loanForm, startDate: e.target.value })}
                      className="input font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Security / Collateral (गिरवी सामान - Optional)
                    </label>
                    <input
                      type="text"
                      value={loanForm.securityItem}
                      onChange={(e) => setLoanForm({ ...loanForm, securityItem: e.target.value })}
                      placeholder="e.g. Gold / Cheque (उदा. सोना / चेक)"
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Aadhar Card No. (आधार कार्ड नंबर - Optional)
                    </label>
                    <input
                      type="text"
                      value={loanForm.borrowerAadhar}
                      onChange={(e) => setLoanForm({ ...loanForm, borrowerAadhar: e.target.value })}
                      placeholder="XXXX-XXXX-XXXX"
                      className="input font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Address (ऋणी का पता)
                  </label>
                  <input
                    type="text"
                    value={loanForm.borrowerAddress}
                    onChange={(e) => setLoanForm({ ...loanForm, borrowerAddress: e.target.value })}
                    placeholder="e.g. Village / Market Address (गाँव / बाजार का पता)"
                    className="input"
                  />
                </div>

                {/* WhatsApp Agreement Toggle */}
                {!editingLoan && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="sendWhatsAppAgreement"
                      checked={Boolean(loanForm.sendWhatsAppAgreement)}
                      onChange={(e) => setLoanForm({ ...loanForm, sendWhatsAppAgreement: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="sendWhatsAppAgreement" className="cursor-pointer select-none flex-1 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                        <MessageCircle size={14} className="text-emerald-600 dark:text-emerald-400" />
                        <span>Send WhatsApp Receipt & Agreement (व्हाट्सएप पर लोन पर्ची भेजें)</span>
                      </div>
                      <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                        Borrower receives instant agreement, rate and terms on WhatsApp (ग्राहक को तुरंत सभी शर्तें भेजी जाएँगी).
                      </p>
                    </label>
                  </div>
                )}
              </div>

              <div className="p-3 sm:px-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel (रद्द करें)
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-600/20 bg-purple-600 hover:bg-purple-700"
                >
                  {submitting ? <RotateCcw className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                  <span>{editingLoan ? "Update Loan (अपडेट करें)" : "Disburse Loan (लोन स्वीकृत करें)"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: RECEIVE REPAYMENT (किस्त / ब्याज जमा)                             */}
      {/* ========================================================================= */}
      {isRepayModalOpen && repayLoan && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Coins size={20} />
                <div>
                  <h3 className="font-bold text-sm">Receive Repayment (किस्त / ब्याज जमा करें)</h3>
                  <p className="text-[11px] text-emerald-100">
                    Deposit interest or repay principal (ब्याज या मूलधन जमा)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRepayModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Borrower & Live Due Snapshot */}
            <div className="p-4 bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs flex-shrink-0">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {repayLoan.borrowerName}
                </p>
                <p className="text-slate-500 font-mono">{repayLoan.borrowerPhone}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Total Due (कुल बाकी)
                </span>
                <p className="font-black font-mono text-rose-600 text-base">
                  ₹{Number(repayLoan.interestCalc?.netPayable || repayLoan.remainingPrincipal).toFixed(2)}
                </p>
                <span className="text-[10px] text-purple-600 font-mono">
                  (Principal: ₹{repayLoan.remainingPrincipal} + Int: ₹{repayLoan.interestCalc?.unpaidInterest || 0})
                </span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleRecordRepayment} className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs">
              <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
                {/* Repayment Type Tabs */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Repayment Type (जमा का प्रकार) *
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-white/5 rounded-xl text-center">
                    {[
                      { id: "INTEREST_ONLY", label: "Interest (केवल ब्याज)" },
                      { id: "PRINCIPAL_ONLY", label: "Principal (मूलधन)" },
                      { id: "FULL_SETTLEMENT", label: "Full (पूर्ण चुकता)" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setRepayForm({
                            ...repayForm,
                            repaymentType: t.id,
                            amount:
                              t.id === "INTEREST_ONLY"
                                ? (repayLoan.interestCalc?.unpaidInterest || 0).toString()
                                : t.id === "FULL_SETTLEMENT"
                                ? (repayLoan.interestCalc?.netPayable || 0).toString()
                                : repayLoan.remainingPrincipal.toString(),
                          });
                        }}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] transition ${
                          repayForm.repaymentType === t.id
                            ? "bg-white dark:bg-obsidian-900 text-purple-700 dark:text-purple-400 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount Input */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount Paid (जमा राशि ₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      required
                      value={repayForm.amount}
                      onChange={(e) => setRepayForm({ ...repayForm, amount: e.target.value })}
                      className="input pl-8 font-mono text-base font-bold text-emerald-600"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Payment Mode (भुगतान माध्यम) *
                    </label>
                    <select
                      value={repayForm.paymentMethod}
                      onChange={(e) => setRepayForm({ ...repayForm, paymentMethod: e.target.value })}
                      className="input font-medium"
                    >
                      <option value="Cash">Cash (नकद)</option>
                      <option value="UPI">UPI (QR / GPay / PhonePe)</option>
                      <option value="Bank Transfer">Bank Transfer (बैंक)</option>
                      <option value="Cheque">Cheque (चेक)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      UTR / Cheque No. (संदर्भ नंबर)
                    </label>
                    <input
                      type="text"
                      value={repayForm.referenceNumber}
                      onChange={(e) => setRepayForm({ ...repayForm, referenceNumber: e.target.value })}
                      placeholder="Ref / UTR / Cheque"
                      className="input font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Notes / Remarks (विवरण / टिप्पणी)
                  </label>
                  <input
                    type="text"
                    value={repayForm.notes}
                    onChange={(e) => setRepayForm({ ...repayForm, notes: e.target.value })}
                    placeholder="e.g. Paid in cash at shop (उदा. नकद दिया)"
                    className="input"
                  />
                </div>

                {/* WhatsApp Receipt Toggle */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="repaySendWhatsApp"
                    checked={Boolean(repayForm.sendWhatsAppReceipt)}
                    onChange={(e) => setRepayForm({ ...repayForm, sendWhatsAppReceipt: e.target.checked })}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                  />
                  <label htmlFor="repaySendWhatsApp" className="cursor-pointer select-none flex-1 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <MessageCircle size={14} className="text-emerald-600" />
                      <span>Send WhatsApp Receipt (WhatsApp पर भुगतान रसीद भेजें)</span>
                    </div>
                    <p className="text-[11px] text-emerald-700/80 mt-0.5">
                      Borrower will receive instant WhatsApp receipt with updated balance (ग्राहक को जमा पर्ची भेजी जाएगी).
                    </p>
                  </label>
                </div>
              </div>

              <div className="p-3 sm:px-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRepayModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel (रद्द करें)
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-700"
                >
                  {submitting ? <RotateCcw className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                  <span>Save Repayment (जमा दर्ज करें)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: LOAN PASSBOOK & TRANSACTIONS (ऋण पासबुक)                          */}
      {/* ========================================================================= */}
      {isPassbookModalOpen && passbookLoan && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-scaleUp">
            {/* Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                    <span>{passbookLoan.borrowerName}</span>
                    <span className="text-xs font-mono font-normal text-slate-400">
                      ({passbookLoan.borrowerPhone})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Rate (ब्याज दर): ₹{passbookLoan.monthlyRate}% pm (सैकड़ा) • Start Date (प्रारंभ):{" "}
                    {new Date(passbookLoan.startDate).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPrintLoan(passbookLoan);
                    setIsPrintModalOpen(true);
                  }}
                  className="btn-secondary py-1 px-2.5 text-xs text-purple-400 border-purple-500/30 hover:bg-purple-500/10 flex items-center gap-1 font-bold"
                >
                  <Printer size={13} />
                  <span>Print (पर्ची)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPassbookModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Live Financial Strip */}
            <div className="p-4 bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold">
                  Remaining Principal (शेष मूलधन)
                </span>
                <p className="text-base font-black font-mono text-slate-900 dark:text-white mt-0.5">
                  ₹{Number(passbookLoan.remainingPrincipal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-purple-600 uppercase font-bold">
                  Accrued Interest (बना ब्याज - {passbookLoan.interestCalc?.elapsedDays || 0} दिन)
                </span>
                <p className="text-base font-black font-mono text-purple-600 mt-0.5">
                  ₹{Number(passbookLoan.interestCalc?.unpaidInterest || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-rose-600 uppercase font-bold">
                  Total Due (कुल बाकी)
                </span>
                <p className="text-base font-black font-mono text-rose-600 mt-0.5">
                  ₹{Number(passbookLoan.interestCalc?.netPayable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-emerald-600 uppercase font-bold">
                  Total Interest Paid (कुल प्राप्त ब्याज)
                </span>
                <p className="text-base font-black font-mono text-emerald-600 mt-0.5">
                  ₹{Number(passbookLoan.totalInterestPaid || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* Transactions List */}
            <div className="flex-1 overflow-y-auto p-4">
              {loadingPassbook ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <RotateCcw className="animate-spin inline-block mr-2" size={16} />
                  Loading passbook journal (पासबुक लोड हो रही है)...
                </div>
              ) : passbookTransactions.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No transactions recorded (कोई लेन-देन नहीं मिला).
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 font-bold uppercase text-[10px] text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2.5 px-3">Date (दिनांक)</th>
                        <th className="py-2.5 px-3">Type (प्रकार)</th>
                        <th className="py-2.5 px-3">Particulars / Ref (विवरण व संदर्भ)</th>
                        <th className="py-2.5 px-3 text-right">Paid In / Cr (जमा ₹)</th>
                        <th className="py-2.5 px-3 text-right">Principal Bal (शेष मूलधन ₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                      {passbookTransactions.map((tx) => {
                        const isCredit = tx.type !== "DISBURSEMENT";

                        return (
                          <tr key={tx._id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                            <td className="py-2.5 px-3 font-sans text-slate-600 text-[11px]">
                              {new Date(tx.date || tx.createdAt).toLocaleDateString("en-IN")}
                            </td>
                            <td className="py-2.5 px-3 font-sans">
                              {tx.type === "DISBURSEMENT" && (
                                <span className="text-blue-700 font-bold text-[10px] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                  Loan Disbursed (लोन दिया)
                                </span>
                              )}
                              {tx.type === "INTEREST_PAYMENT" && (
                                <span className="text-emerald-700 font-bold text-[10px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  Interest Paid (ब्याज जमा)
                                </span>
                              )}
                              {tx.type === "PRINCIPAL_REPAYMENT" && (
                                <span className="text-teal-700 font-bold text-[10px] bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                                  Principal Repaid (मूलधन वापसी)
                                </span>
                              )}
                              {tx.type === "FULL_SETTLEMENT" && (
                                <span className="text-purple-700 font-bold text-[10px] bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                  Full Settlement (पूर्ण चुकता)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-[11px]">
                              <div>{tx.notes || tx.paymentMethod}</div>
                              {tx.referenceNumber && (
                                <span className="text-[10px] text-slate-400 font-mono">
                                  Ref: {tx.referenceNumber}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                              {isCredit ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <span>₹{Number(tx.amount).toFixed(2)}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSendRepaymentWhatsApp(
                                        passbookLoan,
                                        tx.amount,
                                        tx.type,
                                        tx.remainingPrincipalAfter,
                                        tx.unpaidInterestAfter,
                                        tx.totalOutstandingAfter,
                                        tx.paymentMethod,
                                        tx.referenceNumber,
                                        tx.date
                                      )
                                    }
                                    className="p-1 rounded hover:bg-emerald-100 text-emerald-600 transition"
                                    title="Send WhatsApp Receipt (WhatsApp पर रसीद भेजें)"
                                  >
                                    <MessageCircle size={12} />
                                  </button>
                                </div>
                              ) : (
                                "-"
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                              ₹{Number(tx.remainingPrincipalAfter).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer with Pagination & Clear Ledger */}
            <div className="p-3 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="text-slate-500 text-[11px]">
                {passbookPagination.total > 0 ? (
                  <span>
                    Showing <strong>{(passbookPage - 1) * 10 + 1}</strong> to{" "}
                    <strong>{Math.min(passbookPage * 10, passbookPagination.total)}</strong> of{" "}
                    <strong>{passbookPagination.total}</strong> transactions (कुल {passbookPagination.total} लेन-देन)
                  </span>
                ) : (
                  <span>0 Transactions (0 लेन-देन)</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!passbookPagination.hasPrev || loadingPassbook}
                  onClick={() => fetchPassbookPage(passbookLoan._id, passbookPage - 1)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>

                <span className="font-mono font-bold px-2 py-1 bg-slate-200/60 rounded">
                  {passbookPage} / {passbookPagination.totalPages || 1}
                </span>

                <button
                  type="button"
                  disabled={!passbookPagination.hasNext || loadingPassbook}
                  onClick={() => fetchPassbookPage(passbookLoan._id, passbookPage + 1)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>

                {/* Clear Ledger Button (If settled ₹0) */}
                {(passbookLoan.interestCalc?.netPayable || 0) <= 0.01 && passbookPagination.total > 0 && (
                  <button
                    type="button"
                    onClick={() => handlePromptClearLedger(passbookLoan)}
                    className="btn-secondary py-1.5 px-3 text-xs ml-1 text-rose-600 border-rose-300 hover:bg-rose-50 flex items-center gap-1 font-bold"
                  >
                    <Trash2 size={13} />
                    <span>Clear Records (खाता साफ करें)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsPassbookModalOpen(false)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Close (बंद करें)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CALL FOLLOW-UP NOTES                                             */}
      {/* ========================================================================= */}
      {isFollowUpModalOpen && followUpLoan && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-scaleUp">
            <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PhoneCall size={18} />
                <h3 className="font-bold text-sm">Call & Follow-up Log (कॉल फॉलो-अप व तकादा नोट)</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFollowUpModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitFollowUp} className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1">Call Status (कॉल परिणाम) *</label>
                <select
                  value={followUpForm.callStatus}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, callStatus: e.target.value })}
                  className="input font-medium"
                >
                  <option value="Promised to Pay">Promised to Pay (भुगतान का वादा किया)</option>
                  <option value="Call Not Picked">Call Not Picked (फ़ोन नहीं उठाया)</option>
                  <option value="Switched Off">Switched Off (फ़ोन स्विच ऑफ था)</option>
                  <option value="Asked to Call Later">Asked to Call Later (बाद में बात करने को कहा)</option>
                  <option value="Dispute">Dispute / Objection (हिसाब पर आपत्ति)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Promise Date (वादे की तारीख)</label>
                  <input
                    type="date"
                    value={followUpForm.promiseDate}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, promiseDate: e.target.value })}
                    className="input font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Promised Amount (वादा राशि ₹)</label>
                  <input
                    type="number"
                    value={followUpForm.promisedAmount}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, promisedAmount: e.target.value })}
                    placeholder="e.g. 5000"
                    className="input font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Call Notes / Summary (बातचीत का विवरण)</label>
                <input
                  type="text"
                  value={followUpForm.notes}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })}
                  placeholder="e.g. Promised to deposit interest on Monday (सोमवार को देंगे)"
                  className="input"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFollowUpModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel (रद्द करें)
                </button>
                <button
                  type="submit"
                  disabled={submittingFollowUp}
                  className="btn-primary py-2 px-4 text-xs font-bold bg-blue-600 hover:bg-blue-700"
                >
                  {submittingFollowUp ? <RotateCcw className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                  <span>Save Follow-up (तकादा सेव करें)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: CLEAR LEDGER CONFIRMATION                                        */}
      {/* ========================================================================= */}
      {clearLoanTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-scaleUp">
            <div className="p-4 bg-gradient-to-r from-rose-600 to-red-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 size={20} />
                <h3 className="font-bold text-sm">Clear Old Records (पुराना खाता साफ करें)</h3>
              </div>
              <button
                type="button"
                onClick={() => setClearLoanTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                <p className="font-bold text-sm">{clearLoanTarget.borrowerName}</p>
                <p className="text-[11px] font-mono">{clearLoanTarget.borrowerPhone}</p>
                <p className="mt-1 text-xs">
                  Current Balance (वर्तमान बकाया):{" "}
                  <strong className="text-emerald-600 font-mono">₹0.00 (Fully Settled / पूर्ण चुकता)</strong>
                </p>
              </div>

              <p className="text-slate-600 leading-relaxed">
                Since this loan is fully settled (₹0.00 balance), do you want to remove all past transaction history to keep the ledger clean? (चूँकि यह खाता ₹0.00 चुकता हो चुका है, क्या आप इसके सभी पुराने लेन-देन रिकॉर्ड हटाना चाहते हैं?)
              </p>

              <div className="p-2.5 rounded-lg bg-slate-100 border text-[11px] text-slate-500">
                ℹ️ <strong>Safe (सुरक्षित):</strong> Borrower profile will remain safe; only the transaction journal will be cleared (ऋणी की प्रोफाइल सुरक्षित रहेगी, केवल पुराना इतिहास हटेगा).
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setClearLoanTarget(null)}
                  disabled={clearingLoan}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel (रद्द करें)
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearLedger}
                  disabled={clearingLoan}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  {clearingLoan ? <RotateCcw className="animate-spin" size={14} /> : <Trash2 size={14} />}
                  <span>Yes, Clear Ledger (हाँ, पुराना खाता साफ करें)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINT STATEMENT MODAL                                                     */}
      {/* ========================================================================= */}
      {isPrintModalOpen && printLoan && (
        <LoanLedgerModal
          isOpen={isPrintModalOpen}
          onClose={() => {
            setIsPrintModalOpen(false);
            setPrintLoan(null);
          }}
          loan={printLoan}
        />
      )}

      {/* ========================================================================= */}
      {/* FLOATING REPAYMENT SUCCESS TOAST (Popup Blocker Safety)                   */}
      {/* ========================================================================= */}
      {lastRepayReceipt && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-emerald-500/40 text-white p-4 rounded-2xl shadow-2xl max-w-sm w-full animate-slideUp flex flex-col gap-2.5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <h4 className="font-bold text-xs text-white">Payment Recorded! (जमा सफल)</h4>
                <p className="text-[11px] text-slate-300 font-medium">
                  {lastRepayReceipt.loan.borrowerName} • ₹
                  {Number(lastRepayReceipt.amountPaid).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastRepayReceipt(null)}
              className="text-slate-400 hover:text-white p-1 rounded"
            >
              <X size={14} />
            </button>
          </div>

          <div className="bg-white/5 p-2 rounded-xl text-[11px] font-mono flex justify-between items-center text-slate-300">
            <span>Remaining Due (बाकी हिसाब):</span>
            <span className="font-bold text-xs text-emerald-400">
              ₹{Number(lastRepayReceipt.netPayable).toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              handleSendRepaymentWhatsApp(
                lastRepayReceipt.loan,
                lastRepayReceipt.amountPaid,
                lastRepayReceipt.repaymentType,
                lastRepayReceipt.remainingPrincipal,
                lastRepayReceipt.unpaidInterest,
                lastRepayReceipt.netPayable,
                lastRepayReceipt.paymentMethod,
                lastRepayReceipt.referenceNumber,
                lastRepayReceipt.date
              )
            }
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
          >
            <MessageCircle size={15} />
            <span>Send WhatsApp Receipt (WhatsApp पर रसीद भेजें)</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default ByajKhata;
