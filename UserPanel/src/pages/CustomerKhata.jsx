import React, { useState, useEffect, useCallback, useRef } from "react";
import {  BookOpen,  Search,  Plus,  IndianRupee,  Users,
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
  ExternalLink,
  Printer,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Clock,
  PhoneCall,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import BillReceiptModal from "../components/BillReceiptModal";
import CustomerLedgerModal from "../components/CustomerLedgerModal";

export const CustomerKhata = () => {
  const { alert } = useAlert();
  const { shopSettings, user } = useAuth();

  // Data & Pagination
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(15);

  // Store Khata Stats
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalOutstandingUdhar: 0,
    debtorsCount: 0,
    todayFollowUpCount: 0,
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // 'all' | 'today_due' | 'debtors' | 'settled'
  const searchTimeoutRef = useRef(null);

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentCustomer, setPaymentCustomer] = useState(null);

  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [ledgerCustomer, setLedgerCustomer] = useState(null);
  const [ledgerTransactions, setLedgerTransactions] = useState([]);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerPagination, setLedgerPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Call Follow-up Modal State
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpCustomer, setFollowUpCustomer] = useState(null);
  const [followUpForm, setFollowUpForm] = useState({
    callStatus: "Promised to Pay",
    promiseDate: "",
    promisedAmount: "",
    notes: "",
  });
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);

  // Receipt Modal for viewing linked bills
  const [activeReceipt, setActiveReceipt] = useState(null);

  // Customer Ledger Print / PDF Modal State
  const [isPrintLedgerOpen, setIsPrintLedgerOpen] = useState(false);
  const [printLedgerCustomer, setPrintLedgerCustomer] = useState(null);

  // Clear Ledger Confirmation Modal State
  const [clearLedgerTarget, setClearLedgerTarget] = useState(null);
  const [clearingLedger, setClearingLedger] = useState(false);

  // Last Payment Receipt for WhatsApp Share & Toast
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState(null);

  const handleOpenPrintLedger = (cust) => {
    setPrintLedgerCustomer(cust);
    setIsPrintLedgerOpen(true);
  };

  // Submitting States
  const [submitting, setSubmitting] = useState(false);

  // Form State: Add / Edit Customer
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    gstin: "",
    creditLimit: "0",
    openingBalance: "0",
    notes: "",
    customerType: "retail",
    companyName: "",
    creditDays: "0",
    shippingAddress: "",
  });

  // Form State: Receive Payment (Jama Entry)
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "Cash",
    referenceNumber: "",
    notes: "",
    sendWhatsAppReceipt: true,
  });

  /**
   * Fetch Customers List & Overview Stats from API
   */
  const fetchCustomers = useCallback(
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

        const res = await api.get(`/customers?${params.toString()}`);
        if (res.data?.success) {
          setCustomers(res.data.customers || []);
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
        console.error("Fetch customers error:", err);
        alert.error(err.response?.data?.message || "Could not load customer Khata");
      } finally {
        setLoading(false);
      }
    },
    [page, searchQuery, activeFilter, limit, alert]
  );

  useEffect(() => {
    fetchCustomers(1, searchQuery, activeFilter);
  }, []);

  // Debounced Search Change
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setPage(1);
      fetchCustomers(1, val, activeFilter);
    }, 350);
  };

  // Filter Switcher
  const handleFilterChange = (filterVal) => {
    setActiveFilter(filterVal);
    setPage(1);
    fetchCustomers(1, searchQuery, filterVal);
  };

  /**
   * Helper: Determine Follow-up Status Info (Due Today, Overdue, No Answer, Upcoming)
   */
  const getFollowUpStatusInfo = (cust) => {
    if (!cust?.lastFollowUp) return null;
    const isDebtor = (cust.currentBalance || 0) > 0;
    if (!isDebtor) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (cust.lastFollowUp.promiseDate) {
      const pDate = new Date(cust.lastFollowUp.promiseDate);
      pDate.setHours(0, 0, 0, 0);

      const isToday = pDate.getTime() === today.getTime();
      const isOverdue = pDate.getTime() < today.getTime();

      if (isToday) {
        return {
          type: "due_today",
          badgeLabel: "🔥 Aaj Ka Wada (Due Today)",
          dateStr: pDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
          amount: cust.lastFollowUp.promisedAmount,
          notes: cust.lastFollowUp.notes,
          className:
            "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50 font-bold",
        };
      } else if (isOverdue) {
        return {
          type: "overdue",
          badgeLabel: "⚠️ Overdue (तारीख निकल गई)",
          dateStr: pDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
          amount: cust.lastFollowUp.promisedAmount,
          notes: cust.lastFollowUp.notes,
          className:
            "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-300 dark:border-rose-700/50 font-bold",
        };
      } else {
        return {
          type: "upcoming",
          badgeLabel: `📅 Promised (${pDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })})`,
          dateStr: pDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
          amount: cust.lastFollowUp.promisedAmount,
          notes: cust.lastFollowUp.notes,
          className:
            "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-700/40",
        };
      }
    }

    if (
      cust.lastFollowUp.callStatus === "Call Not Picked" ||
      cust.lastFollowUp.callStatus === "Switched Off"
    ) {
      return {
        type: "no_answer",
        badgeLabel: `📞 Baat Nahi Hui (${cust.lastFollowUp.callStatus})`,
        notes: cust.lastFollowUp.notes,
        className:
          "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-700/50 font-bold",
      };
    }

    if (cust.lastFollowUp.callStatus) {
      return {
        type: "other",
        badgeLabel: cust.lastFollowUp.callStatus,
        notes: cust.lastFollowUp.notes,
        className:
          "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300 border-slate-200 dark:border-white/10",
      };
    }

    return null;
  };

  /**
   * Open Add Customer Modal
   */
  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setCustomerForm({
      name: "",
      phone: "",
      email: "",
      address: "",
      gstin: "",
      creditLimit: "0",
      openingBalance: "0",
      notes: "",
      customerType: "retail",
      companyName: "",
      creditDays: "0",
      shippingAddress: "",
    });
    setIsAddEditModalOpen(true);
  };

  /**
   * Open Edit Customer Modal
   */
  const handleOpenEdit = (cust) => {
    setEditingCustomer(cust);
    setCustomerForm({
      name: cust.name || "",
      phone: cust.phone || "",
      email: cust.email || "",
      address: cust.address || "",
      gstin: cust.gstin || "",
      creditLimit: (cust.creditLimit || 0).toString(),
      openingBalance: "0", // Opening balance can only be set at creation
      notes: cust.notes || "",
      customerType: cust.customerType || "retail",
      companyName: cust.companyName || "",
      creditDays: (cust.creditDays || 0).toString(),
      shippingAddress: cust.shippingAddress || "",
    });
    setIsAddEditModalOpen(true);
  };

  /**
   * Save Customer (Create or Update)
   */
  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (!customerForm.name.trim()) {
      alert.warning("Please enter customer name");
      return;
    }
    const cleanPhone = customerForm.phone.trim().replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      alert.warning("Please enter a valid 10-digit mobile number");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: customerForm.name.trim(),
        phone: cleanPhone,
        email: customerForm.email.trim(),
        address: customerForm.address.trim(),
        gstin: customerForm.gstin.trim().toUpperCase(),
        creditLimit: Number(customerForm.creditLimit) || 0,
        openingBalance: Number(customerForm.openingBalance) || 0,
        notes: customerForm.notes.trim(),
        customerType: customerForm.customerType || "retail",
        companyName: customerForm.companyName.trim(),
        creditDays: Number(customerForm.creditDays) || 0,
        shippingAddress: customerForm.shippingAddress.trim(),
      };

      if (editingCustomer) {
        const res = await api.put(`/customers/${editingCustomer._id}`, payload);
        alert.success(res.data?.message || "Customer updated successfully!");
      } else {
        const res = await api.post("/customers", payload);
        alert.success(res.data?.message || "New customer added to Khata!");
      }

      setIsAddEditModalOpen(false);
      fetchCustomers(page, searchQuery, activeFilter);
    } catch (err) {
      console.error("Save customer error:", err);
      alert.error(err.response?.data?.message || "Failed to save customer");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Send WhatsApp Payment Receipt (जमा रसीद + बाकी बैलेंस)
   * Sends 1-click WhatsApp message to customer stating:
   * - How much they paid (Jama Rashi)
   * - Mode & Date/Time
   * - Remaining outstanding balance (Abhi Baki Udhar) or settlement celebration
   */
  const handleSendPaymentWhatsAppReceipt = (
    cust,
    amountPaid,
    remainingBal,
    method = "Cash",
    refNo = "",
    date = new Date()
  ) => {
    if (!cust?.phone) {
      alert.warning("Customer ka phone number nahi mila!");
      return;
    }
    const cleanPhone = String(cust.phone).replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      alert.warning("Valid phone number required to send WhatsApp message!");
      return;
    }

    const storeName = shopSettings?.storeName || "BillSaathi Store";
    const shopPhone = shopSettings?.phone || "";
    const isZero = Number(remainingBal || 0) <= 0.01;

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

    const amtFormatted = Number(amountPaid || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const balFormatted = Math.max(0, Number(remainingBal || 0)).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    let msg = `🧾 *BHUGTAN RASEED (भुगतान रसीद)*\n`;
    msg += `🏢 *${storeName}*\n`;
    msg += `------------------------------------\n`;
    msg += `Namaste *${cust.name}* ji,\n\n`;
    msg += `Aapke dwara udhari bhugtan safaltapoorvak prapt ho gaya hai:\n\n`;
    msg += `💵 *Jama Rashi (Paid):* ₹${amtFormatted}\n`;
    msg += `💳 *Madhyam (Mode):* ${method}${refNo ? ` (Ref: ${refNo})` : ""}\n`;
    msg += `📅 *Tarikh v Samay:* ${dateStr}, ${timeStr}\n`;
    msg += `------------------------------------\n`;
    if (isZero) {
      msg += `🎉 *Badhai ho! Aapka poora hisab chukta ho gaya hai.*\n`;
      msg += `✅ *Abhi Baki Udhar (Remaining Due):* *₹0.00*\n`;
    } else {
      msg += `📊 *Abhi Baki Udhar (Remaining Balance):* *₹${balFormatted}*\n`;
    }
    msg += `------------------------------------\n`;
    msg += `Kripya bhavishya ke record ke liye yeh sandesh sambhal kar rakhein.\n\n`;
    msg += `*Dhanyawad!* 🙏\n`;
    msg += `*- ${storeName}*\n`;
    if (shopPhone) msg += `📞 Sampark: ${shopPhone}\n`;
    if (!isZero && shopSettings?.upiId) msg += `📲 UPI ID: ${shopSettings.upiId}\n`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  /**
   * Prompt to Clear Ledger (Reset history for ₹0 balance customer)
   */
  const handlePromptClearLedger = (cust) => {
    if (Math.abs(Number(cust.currentBalance || 0)) > 0.01) {
      alert.warning(
        `खाता साफ करने के लिए बैलेंस ₹0.00 होना चाहिए। वर्तमान बकाया: ₹${cust.currentBalance.toFixed(2)}`
      );
      return;
    }
    setClearLedgerTarget(cust);
  };

  /**
   * Confirm and execute Clear Ledger
   */
  const handleConfirmClearLedger = async () => {
    if (!clearLedgerTarget) return;

    try {
      setClearingLedger(true);
      const res = await api.post(`/customers/${clearLedgerTarget._id}/clear-ledger`);
      alert.success(
        res.data?.message ||
          `ग्राहक "${clearLedgerTarget.name}" का पुराना खाता साफ कर दिया गया! पासबुक अब खाली है।`
      );
      setClearLedgerTarget(null);

      // Refresh customers list
      fetchCustomers(page, searchQuery, activeFilter);

      // If active ledger passbook is open for this customer, refresh it
      if (isLedgerModalOpen && ledgerCustomer?._id === clearLedgerTarget._id) {
        fetchLedgerPage(clearLedgerTarget._id, 1);
      }
    } catch (err) {
      console.error("Clear ledger error:", err);
      alert.error(err.response?.data?.message || "खाता साफ करने में समस्या आई");
    } finally {
      setClearingLedger(false);
    }
  };

  /**
   * Open Receive Payment Modal
   */
  const handleOpenPayment = (cust) => {
    setPaymentCustomer(cust);
    const hasPhone = Boolean(cust.phone && cust.phone.replace(/\D/g, "").length >= 10);
    setPaymentForm({
      amount: cust.currentBalance > 0 ? cust.currentBalance.toString() : "",
      paymentMethod: "Cash",
      referenceNumber: "",
      notes: "Udhar settlement payment",
      sendWhatsAppReceipt: hasPhone,
    });
    setIsPaymentModalOpen(true);
  };

  /**
   * Submit Payment (Jama Entry)
   */
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const amountVal = Number(paymentForm.amount);
    if (!amountVal || amountVal <= 0) {
      alert.warning("Please enter a valid payment amount greater than ₹0");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post(`/customers/${paymentCustomer._id}/payment`, {
        amount: amountVal,
        paymentMethod: paymentForm.paymentMethod,
        referenceNumber: paymentForm.referenceNumber.trim(),
        notes: paymentForm.notes.trim(),
      });

      const updatedCust = res.data?.customer || {
        ...paymentCustomer,
        currentBalance: Math.max(0, (paymentCustomer.currentBalance || 0) - amountVal),
      };
      const newBal =
        updatedCust.currentBalance !== undefined
          ? updatedCust.currentBalance
          : Math.max(0, (paymentCustomer.currentBalance || 0) - amountVal);

      // Save to receipt state so user can resend or view anytime
      const receiptData = {
        customer: updatedCust,
        amountPaid: amountVal,
        remainingBalance: newBal,
        paymentMethod: paymentForm.paymentMethod,
        referenceNumber: paymentForm.referenceNumber.trim(),
        date: new Date(),
      };
      setLastPaymentReceipt(receiptData);

      // Send WhatsApp receipt if checkbox is checked
      if (paymentForm.sendWhatsAppReceipt && updatedCust.phone) {
        handleSendPaymentWhatsAppReceipt(
          updatedCust,
          amountVal,
          newBal,
          paymentForm.paymentMethod,
          paymentForm.referenceNumber.trim(),
          new Date()
        );
      }

      alert.success(
        res.data?.message ||
          `Payment of ₹${amountVal.toFixed(2)} recorded! Remaining: ₹${newBal.toFixed(2)}`
      );
      setIsPaymentModalOpen(false);

      // Refresh customers and active ledger if open
      fetchCustomers(page, searchQuery, activeFilter);
      if (isLedgerModalOpen && ledgerCustomer?._id === paymentCustomer._id) {
        handleOpenLedger(updatedCust);
      }
    } catch (err) {
      console.error("Record payment error:", err);
      alert.error(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Fetch paginated ledger transactions (Strict 10 items per page)
   */
  const fetchLedgerPage = async (customerId, pageNum = 1) => {
    setLoadingLedger(true);
    try {
      const res = await api.get(`/customers/${customerId}?page=${pageNum}&limit=10`);
      if (res.data?.success) {
        setLedgerCustomer(res.data.customer);
        setLedgerTransactions(res.data.transactions || []);
        setLedgerPagination(
          res.data.pagination || {
            page: pageNum,
            limit: 10,
            total: res.data.transactions?.length || 0,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          }
        );
        setLedgerPage(pageNum);
      }
    } catch (err) {
      console.error("Fetch ledger error:", err);
      alert.error(err.response?.data?.message || "Could not load customer passbook");
    } finally {
      setLoadingLedger(false);
    }
  };

  /**
   * Open Customer Ledger (Passbook)
   */
  const handleOpenLedger = (cust) => {
    setLedgerCustomer(cust);
    setIsLedgerModalOpen(true);
    setLedgerPage(1);
    fetchLedgerPage(cust._id, 1);
  };

  /**
   * Initiate Phone Call & Open Follow-up Input Modal
   */
  const handleInitiateCall = (cust) => {
    if (!cust?.phone) {
      alert.warning("Customer ka phone number nahi mila!");
      return;
    }
    setFollowUpCustomer(cust);
    setFollowUpForm({
      callStatus: "Promised to Pay",
      promiseDate: "",
      promisedAmount: cust.currentBalance > 0 ? cust.currentBalance.toString() : "",
      notes: cust.lastFollowUp?.notes || "",
    });
    setIsFollowUpModalOpen(true);

    // Trigger device dialer
    const cleanPhone = cust.phone.replace(/\D/g, "");
    if (cleanPhone) {
      window.location.href = `tel:${cleanPhone}`;
    }
  };

  /**
   * Submit Call Follow-up & Customer Response
   */
  const handleSubmitFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpCustomer?._id) return;

    try {
      setSubmittingFollowUp(true);
      const res = await api.post(`/customers/${followUpCustomer._id}/follow-up`, {
        callStatus: followUpForm.callStatus,
        promiseDate: followUpForm.promiseDate || undefined,
        promisedAmount: Number(followUpForm.promisedAmount) || 0,
        notes: followUpForm.notes ? followUpForm.notes.trim() : "",
      });

      if (res.data?.success) {
        alert.success(`Call follow-up saved for ${followUpCustomer.name}!`);
        setIsFollowUpModalOpen(false);
        fetchCustomers(page, searchQuery, activeFilter);
      }
    } catch (err) {
      console.error("Save follow-up error:", err);
      alert.error(err.response?.data?.message || "Failed to save call follow-up");
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  /**
   * Send WhatsApp Payment Reminder with 1-Click
   */
  const handleSendWhatsAppReminder = (cust) => {
    if (!cust?.phone) {
      alert.warning("No phone number found for this customer");
      return;
    }
    const cleanPhone = cust.phone.replace(/\D/g, "");
    const dueAmt = (cust.currentBalance || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const storeName = shopSettings?.storeName || "BillSaathi Store";

    const message =
      `Namaste *${cust.name}* ji,\n\n` +
      `Aapke *${storeName}* me *₹${dueAmt}* ka baaki (Udhar) bhugtan pending hai.\n\n` +
      `Kripya samay par bhugtan karke sahyog karein.\n` +
      (shopSettings?.upiId ? `*UPI ID:* ${shopSettings.upiId}\n` : "") +
      (shopSettings?.phone ? `*Sampark:* ${shopSettings.phone}\n\n` : "\n") +
      `Dhanyawad!\n-${storeName}`;

    const url = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  /**
   * Delete Customer (Only allowed if zero balance)
   */
  const handleDeleteCustomer = async (cust) => {
    if (cust.currentBalance > 0) {
      alert.warning(
        `Cannot delete ${cust.name}. They have an active pending Udhar of ₹${cust.currentBalance.toFixed(2)}.`
      );
      return;
    }

    const confirmed = await alert.confirm(
      `Are you sure you want to remove "${cust.name}" from Khata?`,
      "Delete Customer"
    );
    if (!confirmed) return;

    try {
      const res = await api.delete(`/customers/${cust._id}`);
      alert.success(res.data?.message || "Customer removed successfully");
      fetchCustomers(page, searchQuery, activeFilter);
    } catch (err) {
      alert.error(err.response?.data?.message || "Failed to delete customer");
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5">
      {/* 1. Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <BookOpen size={24} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Customer Khata & Udhar Book
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ग्राहक खाता, उधारी हिसाब-किताब, पासबुक लेजर एवं 1-क्लिक व्हाट्सएप तकादा
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchCustomers(page, searchQuery, activeFilter)}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
            title="Refresh Data"
          >
            <RotateCcw size={14} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="btn-primary py-2 px-3.5 text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
          >
            <Plus size={16} />
            <span>+ Add New Customer</span>
          </button>
        </div>
      </div>

      {/* 2. Top Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Outstanding Udhar */}
        <div className="card p-4 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border-amber-200 dark:border-amber-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Total Outstanding Udhar (कुल बाकी)
            </span>
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <IndianRupee size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-900 dark:text-amber-300 mt-2 font-mono">
            ₹
            {Number(stats.totalOutstandingUdhar || 0).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1 flex items-center gap-1 font-medium">
            <span>Market credit across {stats.debtorsCount || 0} customer(s)</span>
          </p>
        </div>

        {/* Total Registered Customers */}
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Customers (कुल ग्राहक)
            </span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
            {stats.totalCustomers || 0}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Registered in shop ledger
          </p>
        </div>

        {/* Debtors Count (Baaki wale) */}
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider">
              Pending Udhar (उधार बाकी)
            </span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <AlertCircle size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-2 font-mono">
            {stats.debtorsCount || 0}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Customers with active credit
          </p>
        </div>

        {/* Settled / Nil Customers */}
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Settled / Clear (हिसाब चुकता)
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 font-mono">
            {Math.max(0, (stats.totalCustomers || 0) - (stats.debtorsCount || 0))}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Zero balance or advance
          </p>
        </div>
      </div>

      {/* 3. Search Bar & Filter Tabs */}
      <div className="card p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by Customer Name or 10-digit Mobile number..."
            className="input pl-9 text-xs"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setPage(1);
                fetchCustomers(1, "", activeFilter);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl text-xs overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => handleFilterChange("all")}
            className={`px-3 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
              activeFilter === "all"
                ? "bg-white dark:bg-obsidian-900 text-slate-900 dark:text-white shadow-sm font-bold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            All ({stats.totalCustomers || 0})
          </button>

          {/* New Tab: Aaj Ka Follow-up / Due */}
          <button
            type="button"
            onClick={() => handleFilterChange("today_due")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeFilter === "today_due"
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md font-bold"
                : "text-blue-700 dark:text-blue-300 hover:bg-blue-500/10"
            }`}
          >
            <Clock size={13} />
            <span>Aaj Ka Follow-up / Due</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                activeFilter === "today_due"
                  ? "bg-white/20 text-white"
                  : (stats.todayFollowUpCount || 0) > 0
                  ? "bg-rose-500 text-white animate-pulse"
                  : "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
              }`}
            >
              {stats.todayFollowUpCount || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange("debtors")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1 whitespace-nowrap ${
              activeFilter === "debtors"
                ? "bg-amber-500 text-white shadow-sm font-bold"
                : "text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
            }`}
          >
            <span>Udhar Baaki</span>
            <span className="text-[10px] bg-black/20 px-1.5 py-0.2 rounded-full font-mono">
              {stats.debtorsCount || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange("settled")}
            className={`px-3 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
              activeFilter === "settled"
                ? "bg-emerald-600 text-white shadow-sm font-bold"
                : "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
            }`}
          >
            Settled / Nil
          </button>
        </div>
      </div>

      {/* 4. Customer Directory Table */}
      <div className="card overflow-hidden">
        {/* Today's Follow-up Helper Banner */}
        {activeFilter === "today_due" && (
          <div className="p-3 bg-blue-50/80 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
              <Clock size={15} className="text-blue-600 dark:text-blue-400" />
              <span>
                <strong>Aaj Ke Tagaade (Due & Overdue Follow-ups):</strong> In customers ne aaj ka payment date diya hai, ya inki date nikal chuki hai (overdue), ya inse baat nahi hui hai.
              </span>
            </div>
            <span className="text-[11px] font-bold font-mono text-blue-700 dark:text-blue-300">
              {totalCount} Customer(s)
            </span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Customer Details</th>
                <th className="py-3 px-3">Phone & WhatsApp</th>
                <th className="py-3 px-3">Credit Limit</th>
                <th className="py-3 px-4 text-right">Current Balance (बाकी)</th>
                <th className="py-3 px-4 text-center">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <RotateCcw className="animate-spin inline-block mr-2" size={18} />
                    Loading Customer Khata records...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <BookOpen size={36} className="text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">
                        {searchQuery
                          ? `No customer found matching "${searchQuery}"`
                          : activeFilter === "today_due"
                          ? "Sabhi follow-ups clear hain! Aaj kisi ka payment due nahi hai."
                          : "No customers in Khata yet"}
                      </p>
                      <p className="text-xs text-slate-400">
                        {activeFilter === "today_due"
                          ? "Jab aap kisi customer ko call karke payment promise date set karenge ya baat nahi hogi, to wo yahan aayenge."
                          : "Create bills with \"Udhar\" or click \"+ Add New Customer\" above."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                customers.map((cust) => {
                  const balance = cust.currentBalance || 0;
                  const isDebtor = balance > 0;
                  const isAdvance = balance < 0;

                  return (
                    <tr
                      key={cust._id}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition"
                    >
                      {/* Customer Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-emerald-500 text-white font-bold flex items-center justify-center text-xs shadow-sm flex-shrink-0">
                            {cust.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                              <span>{cust.name}</span>
                              {cust.customerType === "wholesale" ? (
                                <span className="text-[10px] bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 px-1.5 py-0.2 rounded border border-purple-200 dark:border-purple-700/50 font-bold">
                                  📦 थोक (Wholesale)
                                </span>
                              ) : null}
                              {cust.companyName && (
                                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                                  ({cust.companyName})
                                </span>
                              )}
                              {cust.gstin && (
                                <span className="text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 px-1.5 py-0.2 rounded border border-blue-200 dark:border-blue-500/20 font-mono">
                                  GSTIN: {cust.gstin}
                                </span>
                              )}
                              {cust.creditDays > 0 && (
                                <span className="text-[10px] bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-500/20">
                                  ⏱️ {cust.creditDays}d Credit
                                </span>
                              )}
                            </div>
                            {cust.address && (
                              <p className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">
                                {cust.address}
                              </p>
                            )}
                            {(() => {
                              const fInfo = getFollowUpStatusInfo(cust);
                              if (!fInfo) return null;
                              return (
                                <div
                                  className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border ${fInfo.className}`}
                                  title={fInfo.notes || fInfo.badgeLabel}
                                >
                                  {fInfo.type === "due_today" && (
                                    <Clock size={10} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                                  )}
                                  {fInfo.type === "overdue" && (
                                    <AlertCircle size={10} className="shrink-0 text-rose-600 dark:text-rose-400" />
                                  )}
                                  {(fInfo.type === "no_answer" || fInfo.type === "upcoming" || fInfo.type === "other") && (
                                    <PhoneCall size={9} className="shrink-0" />
                                  )}

                                  <span>{fInfo.badgeLabel}</span>

                                  {fInfo.amount > 0 && (
                                    <span className="font-mono font-black">
                                      (₹{Number(fInfo.amount).toLocaleString("en-IN")})
                                    </span>
                                  )}

                                  {fInfo.notes && (
                                    <span className="truncate max-w-[140px] opacity-80">
                                      : {fInfo.notes}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      {/* Phone & WhatsApp / Call Links */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                            {cust.phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleInitiateCall(cust)}
                            className="p-1 rounded text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition"
                            title="Call Customer & Log Follow-up"
                          >
                            <PhoneCall size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendWhatsAppReminder(cust)}
                            className="p-1 rounded text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition"
                            title="Open WhatsApp Chat / Reminder"
                          >
                            <MessageCircle size={15} />
                          </button>
                        </div>
                      </td>

                      {/* Credit Limit */}
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-mono">
                        {cust.creditLimit > 0 ? (
                          <span>₹{cust.creditLimit.toLocaleString("en-IN")}</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No Limit</span>
                        )}
                      </td>

                      {/* Current Balance */}
                      <td className="py-3 px-4 text-right">
                        {isDebtor ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="text-sm font-black font-mono text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-500/20">
                              ₹
                              {balance.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                            <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                              ● Udhar Baaki
                            </span>
                          </div>
                        ) : isAdvance ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="text-sm font-black font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-500/20">
                              ₹
                              {Math.abs(balance).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                            <span className="text-[9px] font-bold text-blue-500 mt-0.5">
                              ● Advance Jama
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-end">
                            <span className="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                              ₹0.00
                            </span>
                            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                              ✓ All Clear
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Quick Action Buttons */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Receive Payment (Jama) */}
                          <button
                            type="button"
                            onClick={() => handleOpenPayment(cust)}
                            className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm transition"
                            title="Collect cash or UPI payment from customer"
                          >
                            <CreditCard size={12} />
                            <span>जमा (Pay)</span>
                          </button>

                          {/* View Passbook / Ledger */}
                          <button
                            type="button"
                            onClick={() => handleOpenLedger(cust)}
                            className="py-1 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-slate-200 font-semibold text-[11px] flex items-center gap-1 transition"
                            title="View statement / ledger passbook"
                          >
                            <BookOpen size={12} />
                            <span>खाता</span>
                          </button>

                          {/* Call & Follow-up */}
                          <button
                            type="button"
                            onClick={() => handleInitiateCall(cust)}
                            className="py-1 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20 font-bold text-[11px] flex items-center gap-1 transition"
                            title="Call customer & record follow-up notes"
                          >
                            <PhoneCall size={12} />
                            <span>कॉल</span>
                          </button>

                          {/* WhatsApp Reminder Button (If debtor) */}
                          {isDebtor && (
                            <button
                              type="button"
                              onClick={() => handleSendWhatsAppReminder(cust)}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 transition"
                              title="Send 1-Click WhatsApp Payment Reminder"
                            >
                              <MessageCircle size={14} />
                            </button>
                          )}

                          {/* Print / PDF Ledger Statement */}
                          <button
                            type="button"
                            onClick={() => handleOpenPrintLedger(cust)}
                            className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10 transition"
                            title="Print / Save PDF Statement (खाता पर्ची)"
                          >
                            <Printer size={13} />
                          </button>

                          {/* Clear Old Ledger Records (If settled ₹0 balance) */}
                          {!isDebtor && (cust.currentBalance || 0) <= 0.01 && (
                            <button
                              type="button"
                              onClick={() => handlePromptClearLedger(cust)}
                              className="p-1.5 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                              title="बैलेंस ₹0 है: पुराना लेन-देन हिसाब साफ करें (Clear Old Records)"
                            >
                              <RotateCcw size={13} />
                            </button>
                          )}

                          {/* Edit Customer */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cust)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
                            title="Edit customer details"
                          >
                            <Edit2 size={13} />
                          </button>

                          {/* Delete Customer (if zero balance) */}
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(cust)}
                            disabled={isDebtor}
                            className={`p-1.5 rounded-lg transition ${
                              isDebtor
                                ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                                : "text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                            }`}
                            title={
                              isDebtor
                                ? "Cannot delete with active Udhar"
                                : "Delete customer"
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
            <span className="text-slate-500 dark:text-slate-400">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> (
              {totalCount} customers)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  const p = page - 1;
                  setPage(p);
                  fetchCustomers(p, searchQuery, activeFilter);
                }}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 hover:bg-white dark:hover:bg-white/5 transition"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  const p = page + 1;
                  setPage(p);
                  fetchCustomers(p, searchQuery, activeFilter);
                }}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 hover:bg-white dark:hover:bg-white/5 transition"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: RECEIVE PAYMENT (उधार जमा करें)                                 */}
      {/* ========================================================================= */}
      {isPaymentModalOpen && paymentCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <CreditCard size={20} />
                <div>
                  <h3 className="font-bold text-sm">
                    Receive Payment (उधार जमा)
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    Record payment to decrease customer's Khata balance
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Customer Snapshot Box */}
            <div className="p-4 bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs flex-shrink-0">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {paymentCustomer.name}
                </p>
                <p className="text-slate-500 dark:text-slate-400 font-mono">
                  {paymentCustomer.phone}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">
                  Current Udhar (बाकी)
                </span>
                <p className="font-black font-mono text-amber-700 dark:text-amber-400 text-base">
                  ₹
                  {(paymentCustomer.currentBalance || 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>

            {/* Payment Form with Scrollable Body and Pinned Footer */}
            <form
              onSubmit={handleRecordPayment}
              className="flex flex-col flex-1 min-h-0 overflow-hidden text-xs"
            >
              <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Amount (जमा राशि ₹) *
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
                      value={paymentForm.amount}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, amount: e.target.value })
                      }
                      placeholder="e.g. 500"
                      className="input pl-8 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400"
                      autoFocus
                    />
                  </div>

                  {/* Quick Amount Suggestion Pills */}
                  {paymentCustomer.currentBalance > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[10px] text-slate-400">Quick:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPaymentForm({
                            ...paymentForm,
                            amount: paymentCustomer.currentBalance.toString(),
                          })
                        }
                        className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 text-[10px] font-bold"
                      >
                        Full (₹{paymentCustomer.currentBalance.toFixed(0)})
                      </button>
                      {[500, 1000, 2000]
                        .filter((v) => v < paymentCustomer.currentBalance)
                        .map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPaymentForm({
                                ...paymentForm,
                                amount: val.toString(),
                              })
                            }
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 text-[10px] font-mono hover:bg-slate-200 transition"
                          >
                            ₹{val}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Mode (भुगतान का प्रकार) *
                  </label>
                  <select
                    value={paymentForm.paymentMethod}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })
                    }
                    className="input font-medium"
                  >
                    <option value="Cash">Cash (नकद)</option>
                    <option value="UPI">UPI (GPay / PhonePe / Paytm / QR)</option>
                    <option value="Bank Transfer">Bank Transfer (IMPS / NEFT)</option>
                    <option value="Cheque">Cheque (चेक)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Reference / UTR / Cheque No. (Optional)
                  </label>
                  <input
                    type="text"
                    value={paymentForm.referenceNumber}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        referenceNumber: e.target.value,
                      })
                    }
                    placeholder="e.g. UPI Ref 41829301923"
                    className="input font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Notes (टिप्पणी)
                  </label>
                  <input
                    type="text"
                    value={paymentForm.notes}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, notes: e.target.value })
                    }
                    placeholder="e.g. Paid in shop counter by Ramesh"
                    className="input text-xs"
                  />
                </div>

                {/* WhatsApp Receipt Option */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="sendWhatsAppReceipt"
                    checked={Boolean(paymentForm.sendWhatsAppReceipt)}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        sendWhatsAppReceipt: e.target.checked,
                      })
                    }
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                  />
                  <label
                    htmlFor="sendWhatsAppReceipt"
                    className="cursor-pointer select-none flex-1 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <MessageCircle size={14} className="text-emerald-600 dark:text-emerald-400" />
                      <span>WhatsApp पर भुगतान रसीद भेजें (Send WhatsApp Receipt)</span>
                    </div>
                    <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5 leading-snug">
                      पेमेंट दर्ज होते ही कस्टमर को जमा राशि (₹
                      {Number(paymentForm.amount || 0).toLocaleString("en-IN")}) और बाकी हिसाब (₹
                      {Math.max(
                        0,
                        (paymentCustomer.currentBalance || 0) - Number(paymentForm.amount || 0)
                      ).toLocaleString("en-IN")}
                      ) का विवरण व्हाट्सएप पर भेजा जाएगा।
                    </p>
                  </label>
                </div>
              </div>

              {/* Pinned Footer with Action Buttons */}
              <div className="p-3 sm:px-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                >
                  {submitting ? (
                    <RotateCcw className="animate-spin" size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  <span>Save Payment (जमा दर्ज करें)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CUSTOMER PASSBOOK & LEDGER (ग्राहक पासबुक)                       */}
      {/* ========================================================================= */}
      {isLedgerModalOpen && ledgerCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-scaleUp">
            {/* Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                    <span>{ledgerCustomer.name}</span>
                    <span className="text-xs font-mono font-normal text-slate-400">
                      ({ledgerCustomer.phone})
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Customer Passbook & Ledger Statement (खाता पासबुक)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleInitiateCall(ledgerCustomer)}
                  className="btn-secondary py-1.5 px-2.5 text-xs text-blue-400 border-blue-500/30 hover:bg-blue-500/10 flex items-center gap-1"
                  title="Call Customer & Log Follow-up"
                >
                  <PhoneCall size={14} />
                  <span className="hidden sm:inline">Call (कॉल)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSendWhatsAppReminder(ledgerCustomer)}
                  className="btn-secondary py-1.5 px-2.5 text-xs text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 flex items-center gap-1"
                >
                  <MessageCircle size={14} />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenPrintLedger(ledgerCustomer)}
                  className="btn-secondary py-1.5 px-2.5 text-xs text-purple-400 border-purple-500/30 hover:bg-purple-500/10 flex items-center gap-1"
                  title="Print or Save PDF Statement"
                >
                  <Printer size={14} />
                  <span className="hidden sm:inline">Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenPayment(ledgerCustomer)}
                  className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1"
                >
                  <CreditCard size={14} />
                  <span>+ Receive Payment</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLedgerModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white transition"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Balance Summary Header Bar */}
            <div className="p-4 bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold">
                  Current Balance
                </span>
                <p
                  className={`text-base font-black font-mono mt-0.5 ${
                    ledgerCustomer.currentBalance > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : ledgerCustomer.currentBalance < 0
                      ? "text-blue-600"
                      : "text-emerald-600"
                  }`}
                >
                  ₹
                  {Math.abs(ledgerCustomer.currentBalance || 0).toLocaleString(
                    "en-IN",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}
                  {ledgerCustomer.currentBalance > 0
                    ? " (Udhar)"
                    : ledgerCustomer.currentBalance < 0
                    ? " (Adv)"
                    : ""}
                </p>
              </div>

              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold">
                  Credit Limit
                </span>
                <p className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {ledgerCustomer.creditLimit > 0
                    ? `₹${ledgerCustomer.creditLimit.toLocaleString("en-IN")}`
                    : "No Limit"}
                </p>
              </div>

              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold">
                  Total Entries
                </span>
                <p className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {ledgerPagination.total || ledgerTransactions.length} transaction(s)
                </p>
              </div>

              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold">
                  Customer Since
                </span>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {new Date(ledgerCustomer.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            {/* Transactions List */}
            <div className="flex-1 overflow-y-auto p-4">
              {loadingLedger ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <RotateCcw className="animate-spin inline-block mr-2" size={16} />
                  Loading passbook ledger...
                </div>
              ) : ledgerTransactions.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs space-y-1">
                  <p className="font-semibold text-slate-600 dark:text-slate-300">
                    No transactions found in this customer's ledger.
                  </p>
                  <p>Bills created on Udhar or payments will appear here.</p>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/90 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 font-bold uppercase text-[10px] text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Details / Reference</th>
                        <th className="py-2.5 px-3 text-right">Debit (उधार)</th>
                        <th className="py-2.5 px-3 text-right">Credit (जमा)</th>
                        <th className="py-2.5 px-3 text-right">Balance After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                      {ledgerTransactions.map((tx) => {
                        const isDebit = tx.type === "DEBIT";
                        const isCredit = tx.type === "CREDIT";

                        return (
                          <tr
                            key={tx._id}
                            className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                          >
                            {/* Date */}
                            <td className="py-2.5 px-3 text-[11px] font-sans text-slate-600 dark:text-slate-400">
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
                            <td className="py-2.5 px-3">
                              {isDebit ? (
                                <span className="inline-flex items-center gap-1 font-bold text-[10px] text-rose-700 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-500/20 uppercase font-sans">
                                  <ArrowDownLeft size={11} />
                                  <span>Debit (उधार)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-bold text-[10px] text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20 uppercase font-sans">
                                  <ArrowUpRight size={11} />
                                  <span>Credit (जमा)</span>
                                </span>
                              )}
                            </td>

                            {/* Notes / Bill link */}
                            <td className="py-2.5 px-3 text-[11px] font-sans">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                {tx.notes || (isDebit ? "Udhar Sale" : "Payment Received")}
                              </div>
                              {tx.bill && (
                                <button
                                  type="button"
                                  onClick={() => setActiveReceipt(tx.bill)}
                                  className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-mono mt-0.5"
                                >
                                  <span>View Bill #{tx.bill.invoiceNumber}</span>
                                  <ExternalLink size={10} />
                                </button>
                              )}
                              {tx.referenceNumber && (
                                <span className="text-[10px] text-slate-400 block font-mono">
                                  Ref: {tx.referenceNumber} ({tx.paymentMethod})
                                </span>
                              )}
                            </td>

                            {/* Debit Amount */}
                            <td className="py-2.5 px-3 text-right font-bold text-rose-600 dark:text-rose-400">
                              {isDebit ? `₹${tx.amount.toFixed(2)}` : "-"}
                            </td>

                            {/* Credit Amount */}
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                              {isCredit ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <span>₹{tx.amount.toFixed(2)}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSendPaymentWhatsAppReceipt(
                                        ledgerCustomer,
                                        tx.amount,
                                        tx.balanceAfter,
                                        tx.paymentMethod,
                                        tx.referenceNumber,
                                        tx.date || tx.createdAt
                                      )
                                    }
                                    className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition"
                                    title="WhatsApp पर इस जमा की रसीद भेजें"
                                  >
                                    <MessageCircle size={12} />
                                  </button>
                                </div>
                              ) : (
                                "-"
                              )}
                            </td>

                            {/* Balance After */}
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                              ₹{Number(tx.balanceAfter || 0).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer with 10-Item Server Pagination */}
            <div className="p-3 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="text-slate-500 text-[11px] text-center sm:text-left">
                {ledgerPagination.total > 0 ? (
                  <span>
                    Showing{" "}
                    <strong className="text-slate-700 dark:text-slate-300">
                      {(ledgerPage - 1) * 10 + 1}
                    </strong>{" "}
                    to{" "}
                    <strong className="text-slate-700 dark:text-slate-300">
                      {Math.min(ledgerPage * 10, ledgerPagination.total)}
                    </strong>{" "}
                    of{" "}
                    <strong className="text-slate-700 dark:text-slate-300">
                      {ledgerPagination.total}
                    </strong>{" "}
                    entries (10 per page)
                  </span>
                ) : (
                  <span>0 entries</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!ledgerPagination.hasPrev || loadingLedger}
                  onClick={() => fetchLedgerPage(ledgerCustomer._id, ledgerPage - 1)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 font-medium flex items-center gap-1 transition"
                  title="Previous 10 entries"
                >
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>

                <span className="font-mono px-2.5 py-1 bg-slate-200/60 dark:bg-white/10 rounded-md font-bold text-[11px] text-slate-700 dark:text-slate-300">
                  {ledgerPage} / {ledgerPagination.totalPages || 1}
                </span>

                <button
                  type="button"
                  disabled={!ledgerPagination.hasNext || loadingLedger}
                  onClick={() => fetchLedgerPage(ledgerCustomer._id, ledgerPage + 1)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 font-medium flex items-center gap-1 transition"
                  title="Next 10 entries"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>

                {/* Clear Old Ledger Records (Enabled only when balance is ₹0) */}
                {(ledgerCustomer.currentBalance || 0) <= 0.01 &&
                  (ledgerPagination.total > 0 || ledgerTransactions.length > 0) && (
                    <button
                      type="button"
                      onClick={() => handlePromptClearLedger(ledgerCustomer)}
                      className="btn-secondary py-1.5 px-3 text-xs ml-1 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-1 font-bold"
                      title="बैलेंस ₹0 होने पर पुराना हिसाब रिकॉर्ड साफ करें (Reset Ledger)"
                    >
                      <Trash2 size={13} />
                      <span>खाता साफ करें</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => handleOpenPrintLedger(ledgerCustomer)}
                  className="btn-secondary py-1.5 px-3 text-xs ml-1 text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10 flex items-center gap-1 font-bold"
                  title="Print / Save PDF Statement"
                >
                  <Printer size={13} />
                  <span>Print Statement</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLedgerModalOpen(false)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Close Passbook
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD / EDIT CUSTOMER                                              */}
      {/* ========================================================================= */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-emerald-400" />
                <h3 className="font-bold text-sm">
                  {editingCustomer ? "Edit Customer Profile" : "+ Add New Khata Customer"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveCustomer}
              className="flex-1 flex flex-col overflow-hidden min-h-0 text-xs"
            >
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                {/* Customer Type / Category (Retail vs Wholesale) */}
                <div className="bg-slate-50 dark:bg-white/[0.03] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Customer Category / ग्राहक प्रकार *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomerForm({ ...customerForm, customerType: "retail" })}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2 transition ${
                        customerForm.customerType === "retail"
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20 font-bold"
                          : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="text-lg">🛒</span>
                      <div>
                        <div className="text-xs">Retail (खुदरा)</div>
                        <div className="text-[10px] font-normal opacity-75">Walk-in retail credit</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCustomerForm({ ...customerForm, customerType: "wholesale" })}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2 transition ${
                        customerForm.customerType === "wholesale"
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-300 ring-2 ring-purple-500/20 font-bold"
                          : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="text-lg">📦</span>
                      <div>
                        <div className="text-xs">Wholesale Party (थोक डीलर)</div>
                        <div className="text-[10px] font-normal opacity-75">Bulk carton rates & terms</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Customer Contact Person Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerForm.name}
                      onChange={(e) =>
                        setCustomerForm({ ...customerForm, name: e.target.value })
                      }
                      placeholder="e.g. Ramesh Kumar"
                      className="input font-medium"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      10-Digit Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={customerForm.phone}
                      onChange={(e) =>
                        setCustomerForm({ ...customerForm, phone: e.target.value })
                      }
                      placeholder="9876543210"
                      className="input font-mono font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company / Firm Name (फर्म / व्यापार का नाम) {customerForm.customerType === "wholesale" && <span className="text-purple-600 font-bold">*</span>}
                  </label>
                  <input
                    type="text"
                    value={customerForm.companyName}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, companyName: e.target.value })
                    }
                    placeholder="e.g. Agarwal General Trading Co. / Sharma Enterprises"
                    className="input font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Registered Billing Address / City
                  </label>
                  <input
                    type="text"
                    value={customerForm.address}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, address: e.target.value })
                    }
                    placeholder="e.g. Shop No. 12, Main Market, Varanasi"
                    className="input"
                  />
                </div>

                {customerForm.customerType === "wholesale" && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Godown / Delivery / Shipping Address (गोदाम का पता)
                    </label>
                    <input
                      type="text"
                      value={customerForm.shippingAddress}
                      onChange={(e) =>
                        setCustomerForm({ ...customerForm, shippingAddress: e.target.value })
                      }
                      placeholder="e.g. Godown #4, Transport Nagar (यदि बिलिंग पते से अलग हो)"
                      className="input"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      GSTIN (For B2B Invoice)
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={customerForm.gstin}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          gstin: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="09AAAAA0000A1Z5"
                      className="input font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Credit Days (उधार दिन)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={customerForm.creditDays}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          creditDays: e.target.value,
                        })
                      }
                      placeholder="e.g. 15 or 30"
                      className="input font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      Payment due period
                    </span>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Credit Limit (उधार सीमा ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={customerForm.creditLimit}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          creditLimit: e.target.value,
                        })
                      }
                      placeholder="0 = Unlimited"
                      className="input font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      0 means no limit.
                    </span>
                  </div>
                </div>

                {/* Opening Balance (Only shown during customer creation) */}
                {!editingCustomer && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Opening Udhar Balance (पुराना बकाया ₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={customerForm.openingBalance}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          openingBalance: e.target.value,
                        })
                      }
                      placeholder="0 if new customer"
                      className="input font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      If customer already had old pending credit before using this software.
                    </span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Notes / Internal Memo
                  </label>
                  <input
                    type="text"
                    value={customerForm.notes}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, notes: e.target.value })
                    }
                    placeholder="e.g. Trusted contractor, pays weekly"
                    className="input text-xs"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                >
                  {submitting ? (
                    <RotateCcw className="animate-spin" size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  <span>{editingCustomer ? "Update Customer" : "Save to Khata"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CALL CUSTOMER & RECORD FOLLOW-UP (कॉल फॉलो-अप)                   */}
      {/* ========================================================================= */}
      {isFollowUpModalOpen && followUpCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleUp my-auto">
            {/* Modal Header (Fixed top) */}
            <div className="p-3.5 sm:p-4 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white/20 text-white">
                  <PhoneCall size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                    <span>Call Follow-up: {followUpCustomer.name}</span>
                  </h3>
                  <p className="text-[11px] text-blue-100 flex items-center gap-2">
                    <span>📞 {followUpCustomer.phone}</span>
                    <span>•</span>
                    <span>
                      Pending Udhar: ₹
                      {Math.max(0, followUpCustomer.currentBalance || 0).toLocaleString(
                        "en-IN",
                        { minimumFractionDigits: 2 }
                      )}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsFollowUpModalOpen(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Call Action Bar (Fixed) */}
            <div className="px-3.5 py-2.5 bg-blue-50/80 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900/30 flex items-center justify-between flex-shrink-0">
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                Phone dialer open karne ke liye:
              </span>
              <a
                href={`tel:${followUpCustomer.phone.replace(/\D/g, "")}`}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition"
              >
                <PhoneCall size={13} />
                <span>Call ({followUpCustomer.phone})</span>
              </a>
            </div>

            {/* Form with Scrollable Body & Fixed Bottom Footer */}
            <form
              onSubmit={handleSubmitFollowUp}
              className="flex-1 flex flex-col overflow-hidden min-h-0 text-xs"
            >
              <div className="p-3.5 sm:p-4 space-y-3.5 overflow-y-auto flex-1">
                {/* Call Outcome / Baat Kya Hui? */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Call Outcome / Baat Kya Hui? *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: "Promised to Pay", label: "पैसे देने का वादा किया" },
                      { key: "Call Not Picked", label: "फोन नहीं उठाया (No Answer)" },
                      { key: "Switched Off", label: "स्विच ऑफ / नेटवर्क नहीं" },
                      { key: "Dispute / Issue", label: "हिसाब में मतभेद / विवाद" },
                    ].map((item) => {
                      const isSelected = followUpForm.callStatus === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            setFollowUpForm({ ...followUpForm, callStatus: item.key })
                          }
                          className={`p-2.5 rounded-xl border text-left font-medium transition flex flex-col gap-0.5 ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/90 dark:bg-blue-900/30 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20"
                              : "border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.02] text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span className="font-bold text-xs">{item.key}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Conditional Inputs: If Promised to Pay */}
                {followUpForm.callStatus === "Promised to Pay" && (
                  <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl space-y-3">
                    <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                      <Calendar size={14} />
                      <span>Payment Promise Details (कब और कितना देंगे?)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Promised Date (भुगतान तारीख)
                        </label>
                        <input
                          type="date"
                          value={followUpForm.promiseDate}
                          onChange={(e) =>
                            setFollowUpForm({ ...followUpForm, promiseDate: e.target.value })
                          }
                          className="input font-medium"
                        />
                        {/* Date Shortcuts */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const d = new Date();
                              d.setDate(d.getDate() + 1);
                              setFollowUpForm({
                                ...followUpForm,
                                promiseDate: d.toISOString().split("T")[0],
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold hover:bg-emerald-200 transition"
                          >
                            कल
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const d = new Date();
                              d.setDate(d.getDate() + 3);
                              setFollowUpForm({
                                ...followUpForm,
                                promiseDate: d.toISOString().split("T")[0],
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold hover:bg-emerald-200 transition"
                          >
                            3 दिन
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const d = new Date();
                              d.setDate(d.getDate() + 7);
                              setFollowUpForm({
                                ...followUpForm,
                                promiseDate: d.toISOString().split("T")[0],
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold hover:bg-emerald-200 transition"
                          >
                            1 हफ्ता
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Promised Amount (₹ राशि)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={followUpForm.promisedAmount}
                            onChange={(e) =>
                              setFollowUpForm({
                                ...followUpForm,
                                promisedAmount: e.target.value,
                              })
                            }
                            placeholder={followUpCustomer.currentBalance?.toString() || "0"}
                            className="input pl-7 font-mono font-bold"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Pending Udhar: ₹
                          {Math.max(0, followUpCustomer.currentBalance || 0).toLocaleString(
                            "en-IN"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notes / Customer Response */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Customer Response / Call Notes (ग्राहक ने क्या जवाब दिया?)
                  </label>
                  <textarea
                    rows={3}
                    value={followUpForm.notes}
                    onChange={(e) =>
                      setFollowUpForm({ ...followUpForm, notes: e.target.value })
                    }
                    placeholder="e.g. Bole kal subah dukan aake ₹500 de denge..."
                    className="input text-xs"
                  />
                </div>

                {/* Previous Follow-up Info */}
                {followUpCustomer.lastFollowUp?.calledAt && (
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 text-[11px] text-slate-500">
                    <div className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Clock size={12} />
                      <span>
                        Pichli Baat (Last Call):{" "}
                        {new Date(followUpCustomer.lastFollowUp.calledAt).toLocaleString(
                          "en-IN",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </span>
                    </div>
                    <p className="mt-0.5">
                      Outcome:{" "}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {followUpCustomer.lastFollowUp.callStatus}
                      </strong>
                      {followUpCustomer.lastFollowUp.notes &&
                        ` — "${followUpCustomer.lastFollowUp.notes}"`}
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Buttons Footer - Always pinned at bottom */}
              <div className="p-3 sm:px-4 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFollowUpModalOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFollowUp}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 bg-blue-600 hover:bg-blue-700"
                >
                  {submittingFollowUp ? (
                    <RotateCcw className="animate-spin" size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  <span>Save Follow-up (दर्ज करें)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Receipt Modal (When clicked from passbook) */}
      {activeReceipt && (
        <BillReceiptModal
          isOpen={Boolean(activeReceipt)}
          onClose={() => setActiveReceipt(null)}
          billData={activeReceipt}
        />
      )}

      {/* Official Customer Ledger Statement Print / PDF Modal */}
      {isPrintLedgerOpen && printLedgerCustomer && (
        <CustomerLedgerModal
          isOpen={isPrintLedgerOpen}
          onClose={() => {
            setIsPrintLedgerOpen(false);
            setPrintLedgerCustomer(null);
          }}
          customer={printLedgerCustomer}
        />
      )}

      {/* MODAL 5: CLEAR LEDGER CONFIRMATION (खाता साफ करें) */}
      {clearLedgerTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-scaleUp">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-rose-600 to-red-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 size={20} />
                <div>
                  <h3 className="font-bold text-sm">
                    खाता साफ करें (Clear Old Records)
                  </h3>
                  <p className="text-[11px] text-rose-100">
                    Purana len-den hisab passbook se saaf karein
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClearLedgerTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300">
                <p className="font-bold text-sm">{clearLedgerTarget.name}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {clearLedgerTarget.phone}
                </p>
                <p className="mt-2 text-xs">
                  वर्तमान बकाया राशि:{" "}
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                    ₹0.00 (पूर्ण चुकता / Settled)
                  </span>
                </p>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                चूँकि ग्राहक का बैलेंस <strong>₹0.00</strong> हो चुका है, क्या आप इसके सभी पुराने लेन-देन (Debit / Credit) रिकॉर्ड्स हटाना चाहते हैं?
              </p>

              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                ℹ️ <strong>सुरक्षित:</strong> ग्राहक का नाम, मोबाइल नंबर, पता और प्रोफाइल सुरक्षित रहेगा। केवल पुराना पासबुक इतिहास खाली (Reset) होगा।
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setClearLedgerTarget(null)}
                  disabled={clearingLedger}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  रद्द करें (Cancel)
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearLedger}
                  disabled={clearingLedger}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/20 transition disabled:opacity-50"
                >
                  {clearingLedger ? (
                    <RotateCcw className="animate-spin" size={14} />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  <span>हाँ, पुराना हिसाब साफ करें</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING POPUP / TOAST FOR PAYMENT RECEIPT */}
      {lastPaymentReceipt && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-emerald-500/40 text-white p-4 rounded-2xl shadow-2xl max-w-sm w-full animate-slideUp flex flex-col gap-2.5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <h4 className="font-bold text-xs text-white">
                  Payment Recorded! (जमा दर्ज)
                </h4>
                <p className="text-[11px] text-slate-300 font-medium">
                  {lastPaymentReceipt.customer.name} • ₹
                  {Number(lastPaymentReceipt.amountPaid).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastPaymentReceipt(null)}
              className="text-slate-400 hover:text-white p-1 rounded transition"
            >
              <X size={14} />
            </button>
          </div>

          <div className="bg-white/5 p-2 rounded-xl text-[11px] font-mono flex justify-between items-center text-slate-300">
            <span>Remaining Udhar (बाकी):</span>
            <span
              className={`font-bold text-xs ${
                lastPaymentReceipt.remainingBalance <= 0.01
                  ? "text-emerald-400"
                  : "text-amber-400"
              }`}
            >
              ₹
              {Number(lastPaymentReceipt.remainingBalance).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              handleSendPaymentWhatsAppReceipt(
                lastPaymentReceipt.customer,
                lastPaymentReceipt.amountPaid,
                lastPaymentReceipt.remainingBalance,
                lastPaymentReceipt.paymentMethod,
                lastPaymentReceipt.referenceNumber,
                lastPaymentReceipt.date
              )
            }
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/50 transition"
          >
            <MessageCircle size={15} />
            <span>WhatsApp पर रसीद भेजें (Share on WhatsApp)</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default CustomerKhata;

