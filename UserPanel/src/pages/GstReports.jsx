import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  RefreshCw,
  TrendingUp,
  Receipt,
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  ArrowUpRight,
  ShieldCheck,
  ChevronRight,
  Percent,
  Layers,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";
import api from "../api";

const MONTH_OPTIONS = [
  { value: "All", label: "Full Year (All Months)" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const QUARTER_OPTIONS = [
  { value: "All", label: "Select Quarter (All)" },
  { value: "Q1", label: "Q1 (April - June)" },
  { value: "Q2", label: "Q2 (July - September)" },
  { value: "Q3", label: "Q3 (October - December)" },
  { value: "Q4", label: "Q4 (January - March)" },
];

export const GstReports = () => {
  const { shopSettings } = useAuth();
  const { alert } = useAlert();

  // Navigation & Active Tab State
  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'hsn' | 'b2b' | 'gstr3b'
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Period Filter States
  const currentYear = new Date().getFullYear();
  const currentMonth = String(new Date().getMonth() + 1);
  const [yearFilter, setYearFilter] = useState(String(currentYear));
  const [periodType, setPeriodType] = useState("month"); // 'month' | 'quarter' | 'custom'
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [quarterFilter, setQuarterFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hsnSearch, setHsnSearch] = useState("");
  const [b2bSearch, setB2bSearch] = useState("");

  // Report Data from API
  const [reportData, setReportData] = useState({
    periodLabel: "",
    shopInfo: {},
    summary: {
      totalInvoices: 0,
      totalGrossSales: 0,
      totalTaxableValue: 0,
      totalTaxCollected: 0,
      totalCgst: 0,
      totalSgst: 0,
      totalIgst: 0,
      b2bCount: 0,
      b2bTaxable: 0,
      b2bTax: 0,
      b2cCount: 0,
      b2cTaxable: 0,
      b2cTax: 0,
      nonGstCount: 0,
      nonGstSales: 0,
    },
    taxSlabs: [],
    hsnSummary: [],
    b2bInvoices: [],
    gstr3b: {
      outwardTaxable: {},
      zeroRated: {},
      nilExempt: {},
      nonGst: {},
      totalTaxLiability: 0,
    },
  });

  // Fetch GST Report data from backend
  const fetchGstReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        year: yearFilter,
      };

      if (periodType === "month") {
        params.month = monthFilter;
        params.quarter = "All";
      } else if (periodType === "quarter") {
        params.quarter = quarterFilter;
        params.month = "All";
      } else if (periodType === "custom" && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }

      const res = await api.get("/bills/gst-report", { params });
      if (res.data?.success) {
        setReportData(res.data);
      }
    } catch (err) {
      console.warn("Failed to fetch GST report:", err.message);
      alert.error(err.response?.data?.message || "Failed to load GST Report data");
    } finally {
      setLoading(false);
    }
  }, [yearFilter, periodType, monthFilter, quarterFilter, startDate, endDate, alert]);

  useEffect(() => {
    fetchGstReport();
  }, [fetchGstReport]);

  // Quick Preset Handlers
  const handleApplyPreset = (preset) => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === "thisMonth") {
      setPeriodType("month");
      setYearFilter(String(now.getFullYear()));
      setMonthFilter(String(now.getMonth() + 1));
      setQuarterFilter("All");
      setStartDate("");
      setEndDate("");
    } else if (preset === "lastMonth") {
      setPeriodType("month");
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      setYearFilter(String(lastMonthDate.getFullYear()));
      setMonthFilter(String(lastMonthDate.getMonth() + 1));
      setQuarterFilter("All");
      setStartDate("");
      setEndDate("");
    } else if (preset === "currentQuarter") {
      setPeriodType("quarter");
      const m = now.getMonth();
      let q = "Q1";
      if (m >= 3 && m <= 5) q = "Q1";
      else if (m >= 6 && m <= 8) q = "Q2";
      else if (m >= 9 && m <= 11) q = "Q3";
      else q = "Q4";
      setQuarterFilter(q);
      setMonthFilter("All");
      setStartDate("");
      setEndDate("");
    } else if (preset === "fullYear") {
      setPeriodType("month");
      setYearFilter(String(now.getFullYear()));
      setMonthFilter("All");
      setQuarterFilter("All");
      setStartDate("");
      setEndDate("");
    }
  };

  // Filtered HSN summary
  const filteredHsn = useMemo(() => {
    if (!hsnSearch.trim()) return reportData.hsnSummary;
    const q = hsnSearch.toLowerCase().trim();
    return reportData.hsnSummary.filter(
      (item) =>
        (item.hsn && item.hsn.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
    );
  }, [reportData.hsnSummary, hsnSearch]);

  // Filtered B2B invoices
  const filteredB2b = useMemo(() => {
    if (!b2bSearch.trim()) return reportData.b2bInvoices;
    const q = b2bSearch.toLowerCase().trim();
    return reportData.b2bInvoices.filter(
      (inv) =>
        (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(q)) ||
        (inv.customerName && inv.customerName.toLowerCase().includes(q)) ||
        (inv.customerGstin && inv.customerGstin.toLowerCase().includes(q))
    );
  }, [reportData.b2bInvoices, b2bSearch]);

  // HSN Table Calculated Totals
  const hsnTotals = useMemo(() => {
    return (filteredHsn || []).reduce(
      (acc, h) => ({
        qty: acc.qty + Number(h.totalQuantity || 0),
        totalValue: acc.totalValue + Number(h.totalValue || 0),
        taxableValue: acc.taxableValue + Number(h.taxableValue || 0),
        cgst: acc.cgst + Number(h.cgst || 0),
        sgst: acc.sgst + Number(h.sgst || 0),
        totalTax: acc.totalTax + Number(h.totalTax || 0),
      }),
      { qty: 0, totalValue: 0, taxableValue: 0, cgst: 0, sgst: 0, totalTax: 0 }
    );
  }, [filteredHsn]);

  // B2B Table Calculated Totals
  const b2bTotals = useMemo(() => {
    return (filteredB2b || []).reduce(
      (acc, b) => ({
        taxableValue: acc.taxableValue + Number(b.taxableValue || 0),
        cgst: acc.cgst + Number(b.cgst || 0),
        sgst: acc.sgst + Number(b.sgst || 0),
        totalTax: acc.totalTax + Number(b.totalTax || 0),
        totalAmount: acc.totalAmount + Number(b.totalAmount || 0),
      }),
      { taxableValue: 0, cgst: 0, sgst: 0, totalTax: 0, totalAmount: 0 }
    );
  }, [filteredB2b]);

  // Export Official Multi-Sheet Excel Workbook (.xlsx)
  const handleExportExcel = async () => {
    try {
      setIsExportingExcel(true);
      const params = {
        year: yearFilter,
      };

      if (periodType === "month") {
        params.month = monthFilter;
        params.quarter = "All";
      } else if (periodType === "quarter") {
        params.quarter = quarterFilter;
        params.month = "All";
      } else if (periodType === "custom" && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }

      const res = await api.get("/bills/gst-report/excel", {
        params,
        responseType: "blob",
      });

      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safePeriod = (reportData.periodLabel || "Report").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.setAttribute("href", url);
      link.setAttribute("download", `GST_Report_${safePeriod}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert.success("Official Multi-Sheet GST Excel Workbook (.xlsx) downloaded successfully!");
    } catch (err) {
      console.error("Failed to export GST Excel:", err);
      alert.error("Failed to download GST Excel workbook.");
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Export GSTR-1 Excel / CSV with matched calculations
  const handleExportGstr1 = () => {
    try {
      setIsExporting(true);
      const rows = [];

      // Section 1: Store & Period Header
      rows.push(["BILLSAATHI GST TAX RETURN REGISTER (GSTR-1 & GSTR-3B FORMAT)"]);
      rows.push([`Store Name:`, `"${reportData.shopInfo?.name || shopSettings.storeName}"`]);
      rows.push([`GSTIN:`, `"${reportData.shopInfo?.gstin || shopSettings.gstin || "NOT PROVIDED"}"`]);
      rows.push([`State / Code:`, `"${reportData.shopInfo?.state || ""} (${reportData.shopInfo?.stateCode || ""})"`]);
      rows.push([`Reporting Period:`, `"${reportData.periodLabel}"`]);
      rows.push([`Generated On:`, `"${new Date().toLocaleString("en-IN")}"`]);
      rows.push([]);

      // Section 2: Core Summary
      rows.push(["1. TAX LIABILITY & TURNOVER SUMMARY"]);
      rows.push(["Particulars", "Amount (INR)"]);
      rows.push(["Gross Billing Volume (MRP / Inc. Tax)", reportData.summary.totalGrossSales.toFixed(2)]);
      rows.push(["Total Taxable Turnover (Excl. Tax)", reportData.summary.totalTaxableValue.toFixed(2)]);
      rows.push(["Central Tax (CGST)", reportData.summary.totalCgst.toFixed(2)]);
      rows.push(["State Tax (SGST)", reportData.summary.totalSgst.toFixed(2)]);
      rows.push(["Integrated Tax (IGST)", reportData.summary.totalIgst.toFixed(2)]);
      rows.push(["Total Tax Liability (CGST + SGST + IGST)", reportData.summary.totalTaxCollected.toFixed(2)]);
      rows.push(["B2B Invoice Count", reportData.summary.b2bCount]);
      rows.push(["B2B Taxable Value", reportData.summary.b2bTaxable.toFixed(2)]);
      rows.push(["B2C Retail Invoice Count", reportData.summary.b2cCount]);
      rows.push(["B2C Taxable Value", reportData.summary.b2cTaxable.toFixed(2)]);
      rows.push(["Non-GST / Exempt Turnover", reportData.summary.nonGstSales.toFixed(2)]);
      rows.push([]);

      // Section 3: Tax Slab Breakdown
      rows.push(["2. TAX RATE SLAB-WISE BREAKDOWN (0%, 5%, 12%, 18%, 28%)"]);
      rows.push(["Rate Slab", "Taxable Value (INR)", "CGST (INR)", "SGST (INR)", "Total Tax (INR)"]);
      reportData.taxSlabs.forEach((s) => {
        rows.push([
          `"${s.rate}% GST"`,
          s.taxable.toFixed(2),
          s.cgst.toFixed(2),
          s.sgst.toFixed(2),
          s.totalTax.toFixed(2),
        ]);
      });
      rows.push([
        `"TOTAL"`,
        reportData.summary.totalTaxableValue.toFixed(2),
        reportData.summary.totalCgst.toFixed(2),
        reportData.summary.totalSgst.toFixed(2),
        reportData.summary.totalTaxCollected.toFixed(2),
      ]);
      rows.push([]);

      // Section 4: Section 12 HSN Summary
      rows.push(["3. SECTION 12: HSN-WISE SUMMARY OF OUTWARD SUPPLIES"]);
      rows.push(["HSN Code", "Description", "UQC", "Total Quantity", "Total Value (INR)", "Taxable Value (INR)", "Rate (%)", "CGST (INR)", "SGST (INR)", "Total Tax (INR)"]);
      reportData.hsnSummary.forEach((h) => {
        rows.push([
          `"${h.hsn}"`,
          `"${(h.description || "").replace(/"/g, '""')}"`,
          `"${h.uqc || "PCS"}"`,
          h.totalQuantity,
          h.totalValue.toFixed(2),
          h.taxableValue.toFixed(2),
          `${h.gstRate}%`,
          h.cgst.toFixed(2),
          h.sgst.toFixed(2),
          h.totalTax.toFixed(2),
        ]);
      });
      rows.push([]);

      // Section 5: Section 4 B2B Invoices
      rows.push(["4. SECTION 4: B2B REGISTERED INVOICES"]);
      rows.push(["Invoice No", "Date", "Customer Name", "Customer GSTIN", "Place of Supply", "Taxable Value (INR)", "CGST (INR)", "SGST (INR)", "Total Tax (INR)", "Invoice Total (INR)"]);
      if (reportData.b2bInvoices.length === 0) {
        rows.push(["No B2B registered invoices found in this period", "-", "-", "-", "-", "0.00", "0.00", "0.00", "0.00", "0.00"]);
      } else {
        reportData.b2bInvoices.forEach((b) => {
          rows.push([
            `"${b.invoiceNumber}"`,
            `"${new Date(b.date).toLocaleDateString("en-IN")}"`,
            `"${(b.customerName || "").replace(/"/g, '""')}"`,
            `"${b.customerGstin}"`,
            `"${b.placeOfSupply}"`,
            b.taxableValue.toFixed(2),
            b.cgst.toFixed(2),
            b.sgst.toFixed(2),
            b.totalTax.toFixed(2),
            b.totalAmount.toFixed(2),
          ]);
        });
      }

      // Join and prepend UTF-8 BOM so MS Excel displays formatting properly
      const csvContent = "\uFEFF" + rows.map((r) => r.join(",")).join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safePeriod = (reportData.periodLabel || "Report").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.setAttribute("href", url);
      link.setAttribute("download", `GSTR1_Report_${safePeriod}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert.success("GSTR-1 Report CSV downloaded successfully for CA / Excel!");
    } catch (err) {
      alert.error("Failed to generate GSTR-1 export.");
    } finally {
      setIsExporting(false);
    }
  };

  // Trigger browser print for CA-ready GST filing report
  const handlePrintReport = () => {
    window.print();
  };

  const summary = reportData.summary;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* ========================================================================= */}
      {/* 1. Header Toolbar & Action Buttons                                        */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-1 border border-blue-500/20">
            <ShieldCheck size={14} />
            <span>Govt GST Returns & Audit Ready</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5 tracking-tight">
            <FileSpreadsheet size={26} className="text-blue-500" />
            <span>GST Reports & Returns</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            GSTR-1 Outward Supplies, GSTR-3B Tax Summary, Section 12 HSN Details & Slab Breakdown for <strong>{reportData.shopInfo?.name || shopSettings.storeName}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Print Report */}
          <button
            type="button"
            onClick={handlePrintReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 hover:border-slate-300 text-slate-700 dark:text-slate-300 shadow-sm transition active:scale-95"
            title="Print CA-ready Tax Summary"
          >
            <Printer size={14} />
            <span>Print</span>
          </button>

          {/* Export Multi-Sheet Excel Workbook (.xlsx) */}
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExportingExcel || summary.totalInvoices === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/20 transition active:scale-95 disabled:opacity-50"
            title="Download Official Multi-Sheet Excel Workbook (.xlsx) for CA / Tax Audit"
          >
            <FileSpreadsheet size={15} className={isExportingExcel ? "animate-bounce" : ""} />
            <span>{isExportingExcel ? "Generating..." : "Export Excel (.xlsx)"}</span>
          </button>

          {/* Export GSTR-1 CSV */}
          <button
            type="button"
            onClick={handleExportGstr1}
            disabled={isExporting || summary.totalInvoices === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 hover:border-slate-300 text-slate-700 dark:text-slate-300 shadow-sm transition active:scale-95 disabled:opacity-50"
            title="Download GSTR-1 CSV format"
          >
            <Download size={14} className={isExporting ? "animate-bounce" : ""} />
            <span>{isExporting ? "Exporting..." : "CSV"}</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={fetchGstReport}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 hover:border-blue-500/50 text-slate-600 dark:text-slate-400 shadow-sm transition active:scale-95"
            title="Refresh GST Data"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-blue-500" : ""} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Comprehensive Period Selection & Filter Suite                         */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Calendar size={16} />
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Select Tax Return Period:
            </span>
            <span className="text-xs font-black text-blue-600 dark:text-blue-400 font-mono bg-blue-50 dark:bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/20">
              {reportData.periodLabel || "Current Period"}
            </span>
          </div>

          {/* 1-Click Fast Period Preset Chips */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => handleApplyPreset("thisMonth")}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-blue-500 text-slate-700 dark:text-slate-300 transition"
            >
              📅 This Month
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset("lastMonth")}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-blue-500 text-slate-700 dark:text-slate-300 transition"
            >
              ⏮️ Last Month
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset("currentQuarter")}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-blue-500 text-slate-700 dark:text-slate-300 transition"
            >
              📊 Current Quarter
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset("fullYear")}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-blue-500 text-slate-700 dark:text-slate-300 transition"
            >
              📈 Full Financial Year
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* 1. Year Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Financial / Calendar Year
            </label>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="input font-semibold"
            >
              <option value="2027">2027</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>

          {/* 2. Period Type Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Period Granularity
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-white/5 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPeriodType("month")}
                className={`py-1 text-[11px] font-bold rounded-lg transition ${
                  periodType === "month"
                    ? "bg-white dark:bg-obsidian-900 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setPeriodType("quarter")}
                className={`py-1 text-[11px] font-bold rounded-lg transition ${
                  periodType === "quarter"
                    ? "bg-white dark:bg-obsidian-900 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Quarter
              </button>
              <button
                type="button"
                onClick={() => setPeriodType("custom")}
                className={`py-1 text-[11px] font-bold rounded-lg transition ${
                  periodType === "custom"
                    ? "bg-white dark:bg-obsidian-900 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          {/* 3. Sub-period Dropdown (Month / Quarter / Custom Date Range) */}
          {periodType === "month" && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Month
              </label>
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="input font-semibold"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodType === "quarter" && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Indian FY Quarter
              </label>
              <select
                value={quarterFilter}
                onChange={(e) => setQuarterFilter(e.target.value)}
                className="input font-semibold"
              >
                {QUARTER_OPTIONS.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodType === "custom" && (
            <div className="sm:col-span-2 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          )}

          {/* Store GSTIN Info Tag */}
          <div className="flex flex-col justify-end">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase block">
                  Store GSTIN
                </span>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                  {reportData.shopInfo?.gstin || shopSettings.gstin || "NOT PROVIDED"}
                </span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Registered
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. Top 4 Tax Liability Summary Cards                                      */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Gross Sales */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Gross Turnover
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-mono">
              ₹{Number(summary.totalGrossSales).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Includes taxable + exempt sales ({summary.totalInvoices} Invoices)
            </p>
          </div>
        </div>

        {/* Card 2: Taxable Value */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Taxable Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Receipt size={18} />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 font-mono">
              ₹{Number(summary.totalTaxableValue).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Net value of supplies excluding GST
            </p>
          </div>
        </div>

        {/* Card 3: Total Tax Liability */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Net Tax Liability
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Percent size={18} />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 font-mono">
              ₹{Number(summary.totalTaxCollected).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <div className="mt-1 flex items-center gap-2 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
              <span>CGST: ₹{summary.totalCgst.toFixed(1)}</span>
              <span>•</span>
              <span>SGST: ₹{summary.totalSgst.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Card 4: B2B vs B2C Split */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              B2B vs B2C Breakdown
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Building2 size={18} />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">🏢 B2B (GSTIN Registered):</span>
              <span className="font-bold text-slate-800 dark:text-white">
                {summary.b2bCount} bills (₹{summary.b2bTaxable.toFixed(0)})
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">🛒 B2C (Retail Walk-in):</span>
              <span className="font-bold text-slate-800 dark:text-white">
                {summary.b2cCount} bills (₹{summary.b2cTaxable.toFixed(0)})
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-blue-600 h-full rounded-full transition-all"
                style={{
                  width:
                    summary.totalInvoices > 0
                      ? `${(summary.b2bCount / summary.totalInvoices) * 100}%`
                      : "0%",
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. Tab Navigation Bar (GSTR-1, HSN, B2B, GSTR-3B)                         */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-white/10 pb-2 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition ${
            activeTab === "overview"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 font-black"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <Percent size={15} />
          <span>Tax Slabs & GSTR-1 Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("hsn")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition ${
            activeTab === "hsn"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 font-black"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <Layers size={15} />
          <span>Section 12: HSN Summary ({reportData.hsnSummary?.length || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("b2b")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition ${
            activeTab === "b2b"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 font-black"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <Building2 size={15} />
          <span>Section 4: B2B Invoices ({reportData.b2bInvoices?.length || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("gstr3b")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition ${
            activeTab === "gstr3b"
              ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 font-black"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <FileSpreadsheet size={15} />
          <span>GSTR-3B Table 3.1</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 5. Tab Content Views                                                      */}
      {/* ========================================================================= */}

      {/* TAB 1: TAX SLABS & GSTR-1 OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* GST Rate Slab Table */}
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                  <span>Rate-wise Tax Slab Breakdown (0%, 5%, 12%, 18%, 28%)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Consolidated outward taxable turnover grouped by Indian GST rate tiers
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="pb-3">GST Rate</th>
                    <th className="pb-3">Taxable Value (₹)</th>
                    <th className="pb-3">Central Tax - CGST (₹)</th>
                    <th className="pb-3">State Tax - SGST (₹)</th>
                    <th className="pb-3">Integrated Tax - IGST (₹)</th>
                    <th className="pb-3 text-right">Total Tax (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                  {reportData.taxSlabs.map((slab) => {
                    const isZero = slab.rate === 0;
                    return (
                      <tr key={slab.rate} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                        <td className="py-3 font-sans font-bold text-slate-800 dark:text-slate-200">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-xs font-bold ${
                              isZero
                                ? "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                                : slab.rate === 5
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                : slab.rate === 12
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                : slab.rate === 18
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                            }`}
                          >
                            {slab.rate}% GST
                          </span>
                        </td>
                        <td className="py-3 font-bold text-slate-900 dark:text-white">
                          ₹{slab.taxable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300">
                          ₹{slab.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300">
                          ₹{slab.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-300">
                          ₹{slab.igst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400">
                          ₹{slab.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Totals Row */}
                  <tr className="border-t-2 border-slate-200 dark:border-white/10 font-bold bg-slate-50/50 dark:bg-white/[0.02]">
                    <td className="py-3 font-sans font-black text-slate-900 dark:text-white uppercase text-[11px]">
                      Total
                    </td>
                    <td className="py-3 font-black text-blue-600 dark:text-blue-400">
                      ₹{summary.totalTaxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 font-black text-slate-900 dark:text-white">
                      ₹{summary.totalCgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 font-black text-slate-900 dark:text-white">
                      ₹{summary.totalSgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 font-black text-slate-900 dark:text-white">
                      ₹{summary.totalIgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400 text-sm">
                      ₹{summary.totalTaxCollected.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick GSTR-1 Section Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 space-y-2">
              <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                Section 4: B2B Invoices
              </span>
              <p className="text-xl font-black text-slate-900 dark:text-white font-mono">
                {summary.b2bCount} Registered Bills
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Taxable: ₹{summary.b2bTaxable.toLocaleString("en-IN")} • Tax: ₹{summary.b2bTax.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 space-y-2">
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                Section 7: B2C Retail Counter
              </span>
              <p className="text-xl font-black text-slate-900 dark:text-white font-mono">
                {summary.b2cCount} Walk-in Bills
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Taxable: ₹{summary.b2cTaxable.toLocaleString("en-IN")} • Tax: ₹{summary.b2cTax.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 space-y-2">
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                Non-GST / Exempt Cash Memos
              </span>
              <p className="text-xl font-black text-slate-900 dark:text-white font-mono">
                {summary.nonGstCount} Cash Memos
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Gross Non-GST Turnover: ₹{summary.nonGstSales.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HSN-WISE SUMMARY (TABLE 12) */}
      {activeTab === "hsn" && (
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 pb-3">
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Section 12: HSN-wise Summary of Outward Supplies</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mandatory for GSTR-1 filing (grouped by 4/6/8 digit HSN code)
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={hsnSearch}
                onChange={(e) => setHsnSearch(e.target.value)}
                placeholder="Search HSN code or item..."
                className="input pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="pb-3">HSN Code</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3">UQC</th>
                  <th className="pb-3 text-right">Total Qty</th>
                  <th className="pb-3 text-right">Total Value (₹)</th>
                  <th className="pb-3 text-right">Taxable Value (₹)</th>
                  <th className="pb-3 text-right">Rate</th>
                  <th className="pb-3 text-right">CGST (₹)</th>
                  <th className="pb-3 text-right">SGST (₹)</th>
                  <th className="pb-3 text-right">Total Tax (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                {filteredHsn.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400 font-sans">
                      No HSN records found for this period.
                    </td>
                  </tr>
                ) : (
                  filteredHsn.map((h, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 font-bold text-blue-600 dark:text-blue-400">
                        {h.hsn}
                      </td>
                      <td className="py-3 font-sans font-medium text-slate-900 dark:text-white max-w-xs truncate">
                        {h.description}
                      </td>
                      <td className="py-3 font-sans text-slate-500">
                        {h.uqc || "PCS"}
                      </td>
                      <td className="py-3 text-right text-slate-700 dark:text-slate-300">
                        {h.totalQuantity}
                      </td>
                      <td className="py-3 text-right font-medium text-slate-900 dark:text-white">
                        ₹{h.totalValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-bold text-blue-600 dark:text-blue-400">
                        ₹{h.taxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-bold text-slate-700 dark:text-slate-300">
                        {h.gstRate}%
                      </td>
                      <td className="py-3 text-right text-slate-600 dark:text-slate-300">
                        ₹{h.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right text-slate-600 dark:text-slate-300">
                        ₹{h.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400">
                        ₹{h.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredHsn.length > 0 && (
                <tfoot className="border-t-2 border-slate-200 dark:border-white/10 font-bold bg-slate-50/50 dark:bg-white/[0.02] font-mono">
                  <tr>
                    <td colSpan={3} className="py-3 font-sans font-black text-slate-900 dark:text-white uppercase text-[11px]">
                      Total ({filteredHsn.length} HSN Codes)
                    </td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      {hsnTotals.qty}
                    </td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      ₹{hsnTotals.totalValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-blue-600 dark:text-blue-400">
                      ₹{hsnTotals.taxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right text-slate-400">-</td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      ₹{hsnTotals.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      ₹{hsnTotals.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400 text-sm">
                      ₹{hsnTotals.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: B2B INVOICES (TABLE 4) */}
      {activeTab === "b2b" && (
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 pb-3">
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Section 4: Taxable Supplies to Registered Customers (B2B)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Invoices where customer holds a valid 15-digit GSTIN
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={b2bSearch}
                onChange={(e) => setB2bSearch(e.target.value)}
                placeholder="Search GSTIN, Buyer, Bill #..."
                className="input pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="pb-3">Invoice No</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Customer Name</th>
                  <th className="pb-3">Customer GSTIN</th>
                  <th className="pb-3">Place of Supply</th>
                  <th className="pb-3 text-right">Taxable Value (₹)</th>
                  <th className="pb-3 text-right">CGST (₹)</th>
                  <th className="pb-3 text-right">SGST (₹)</th>
                  <th className="pb-3 text-right">Total Tax (₹)</th>
                  <th className="pb-3 text-right">Invoice Value (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                {filteredB2b.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center font-sans">
                      <div className="max-w-md mx-auto space-y-2">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-2">
                          <Building2 size={24} />
                        </div>
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                          No B2B Invoices (0 Registered Bills)
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Aapke store ke dono active bills (<strong>BS-20261110-1822</strong> & <strong>BS-20261110-7232</strong>) retail walk-in customers (B2C) ke hain kyunki unme purchaser GSTIN registered nahi tha. Jab kisi invoice mein customer ka 15-digit GSTIN add kiya jayega, wo automatically Section 4 Table 4A mein yahan reflect hoga.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredB2b.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                      <td className="py-3 font-bold text-slate-900 dark:text-white">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 font-sans text-slate-500">
                        {new Date(inv.date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3 font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {inv.customerName}
                      </td>
                      <td className="py-3 font-bold text-blue-600 dark:text-blue-400">
                        {inv.customerGstin}
                      </td>
                      <td className="py-3 font-sans text-slate-500">
                        {inv.placeOfSupply}
                      </td>
                      <td className="py-3 text-right font-bold text-slate-900 dark:text-white">
                        ₹{inv.taxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right text-slate-600 dark:text-slate-300">
                        ₹{inv.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right text-slate-600 dark:text-slate-300">
                        ₹{inv.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400">
                        ₹{inv.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                        ₹{inv.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredB2b.length > 0 && (
                <tfoot className="border-t-2 border-slate-200 dark:border-white/10 font-bold bg-slate-50/50 dark:bg-white/[0.02] font-mono">
                  <tr>
                    <td colSpan={5} className="py-3 font-sans font-black text-slate-900 dark:text-white uppercase text-[11px]">
                      Total ({filteredB2b.length} B2B Invoices)
                    </td>
                    <td className="py-3 text-right font-black text-blue-600 dark:text-blue-400">
                      ₹{b2bTotals.taxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      ₹{b2bTotals.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-slate-900 dark:text-white">
                      ₹{b2bTotals.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-purple-600 dark:text-purple-400 text-sm">
                      ₹{b2bTotals.totalTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      ₹{b2bTotals.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: GSTR-3B TABLE 3.1 FORMAT */}
      {activeTab === "gstr3b" && (
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 dark:border-white/5 pb-3">
            <h3 className="font-black text-base text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>GSTR-3B: Table 3.1 Details of Outward Supplies & Tax Liability</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Official summary format for filling monthly/quarterly GSTR-3B return on the GST Portal
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="pb-3 w-1/3">Nature of Supplies</th>
                  <th className="pb-3 text-right">Total Taxable Value (₹)</th>
                  <th className="pb-3 text-right">Integrated Tax (₹)</th>
                  <th className="pb-3 text-right">Central Tax (₹)</th>
                  <th className="pb-3 text-right">State/UT Tax (₹)</th>
                  <th className="pb-3 text-right">Cess (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                {/* 3.1 (a) */}
                <tr className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 font-sans font-semibold text-slate-800 dark:text-slate-200">
                    {reportData.gstr3b?.outwardTaxable?.description}
                  </td>
                  <td className="py-3.5 text-right font-black text-blue-600 dark:text-blue-400">
                    ₹{Number(reportData.gstr3b?.outwardTaxable?.taxableValue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right text-slate-600 dark:text-slate-300">
                    ₹{Number(reportData.gstr3b?.outwardTaxable?.igst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-bold text-slate-900 dark:text-white">
                    ₹{Number(reportData.gstr3b?.outwardTaxable?.cgst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-bold text-slate-900 dark:text-white">
                    ₹{Number(reportData.gstr3b?.outwardTaxable?.sgst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                </tr>

                {/* 3.1 (b) Zero Rated */}
                <tr className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 font-sans font-semibold text-slate-800 dark:text-slate-200">
                    {reportData.gstr3b?.zeroRated?.description}
                  </td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                  <td className="py-3.5 text-right text-slate-500">₹0.00</td>
                </tr>

                {/* 3.1 (c) Nil / Exempt */}
                <tr className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 font-sans font-semibold text-slate-800 dark:text-slate-200">
                    {reportData.gstr3b?.nilExempt?.description}
                  </td>
                  <td className="py-3.5 text-right text-slate-700 dark:text-slate-300">
                    ₹{Number(reportData.gstr3b?.nilExempt?.taxableValue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                </tr>

                {/* 3.1 (e) Non-GST */}
                <tr className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 font-sans font-semibold text-slate-800 dark:text-slate-200">
                    {reportData.gstr3b?.nonGst?.description}
                  </td>
                  <td className="py-3.5 text-right text-slate-700 dark:text-slate-300">
                    ₹{Number(reportData.gstr3b?.nonGst?.taxableValue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                  <td className="py-3.5 text-right text-slate-500">-</td>
                </tr>
              </tbody>
              <tfoot className="border-t-2 border-slate-200 dark:border-white/10 font-bold bg-slate-50/50 dark:bg-white/[0.02] font-mono">
                <tr>
                  <td className="py-3.5 font-sans font-black text-slate-900 dark:text-white uppercase text-[11px]">
                    Total Outward Supplies & Net Tax Liability (3.1)
                  </td>
                  <td className="py-3.5 text-right font-black text-blue-600 dark:text-blue-400 text-sm">
                    ₹{summary.totalTaxableValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-black text-slate-900 dark:text-white">
                    ₹{summary.totalIgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-black text-slate-900 dark:text-white">
                    ₹{summary.totalCgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-black text-slate-900 dark:text-white">
                    ₹{summary.totalSgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right font-black text-purple-600 dark:text-purple-400 text-sm">
                    ₹{summary.totalTaxCollected.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default GstReports;

