import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  Store,
  FileText,
  QrCode,
  Printer,
  Save,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Building2,
  Sliders,
  Receipt,
  Percent,
  Sparkles,
  HelpCircle,
  Eye,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Tag,
  Check,
  AlertCircle,
  Scale,
  Boxes,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";

// Indian States and GST State Codes
const INDIAN_STATES = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
];

const BUSINESS_CATEGORIES = [
  "Kirana & General Store",
  "Supermarket & FMCG Mart",
  "Pharmacy & Medical Store",
  "Electronics & Mobile Shop",
  "Apparel, Garments & Footwear",
  "Restaurant, Cafe & Fast Food",
  "Hardware, Paint & Electricals",
  "Wholesaler & Distribution",
  "Jewellery & Accessories",
  "Other Retail / Service Trade",
];

const THERMAL_TERMS_PRESETS = {
  general: "* Goods once sold will not be exchanged without original bill.\n* Items can be exchanged within 7 days.\n* No cash refund.",
  electronics: "* Goods once sold cannot be returned.\n* Warranty by brand service center only.\n* Check device physical condition before leaving counter.",
  garments: "* Exchange allowed within 7 days with original tag & bill.\n* Altered or washed goods cannot be exchanged.\n* No cash refund.",
  pharmacy: "* Refrigerated medicines cannot be returned.\n* Check batch & expiry before leaving counter.\n* Doctor prescription required for schedule drugs.",
};

const A4_TERMS_PRESETS = {
  standard: "1. Goods once sold will not be taken back or exchanged without original invoice.\n2. Interest @18% per annum will be charged if payment is not cleared on presentation.\n3. Our responsibility ceases as soon as goods leave our premises.\n4. All disputes are subject to local city jurisdiction only.",
  credit: "1. Payment terms: Net 15 days from invoice date.\n2. Overdue balance attracts interest @24% p.a.\n3. Goods remain the property of the seller until paid in full.\n4. Claims for discrepancy must be made within 24 hours.",
  warranty: "1. Warranty services provided directly by authorized manufacturer service centers.\n2. Invoice must be produced for warranty claim.\n3. Physical or liquid damage is not covered under warranty.",
};

export const Settings = () => {
  const { user, shopSettings, updateShopSettings } = useAuth();
  const { alert } = useAlert();

  const [activeTab, setActiveTab] = useState("store"); // 'store' | 'tax' | 'printer' | 'payments' | 'pos'
  const [form, setForm] = useState({ ...shopSettings });
  const [saving, setSaving] = useState(false);
  const [previewFormat, setPreviewFormat] = useState(shopSettings.defaultPrinterType || "thermal");
  const [newUnitInput, setNewUnitInput] = useState("");

  const handleAddCustomUnit = (e) => {
    if (e) e.preventDefault();
    const clean = newUnitInput.trim();
    if (!clean) return;
    const existing = form.customUnits || [];
    if (existing.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      alert.warning(`Unit "${clean}" already exists!`);
      return;
    }
    const updatedUnits = [...existing, clean];
    setForm((prev) => ({ ...prev, customUnits: updatedUnits }));
    setNewUnitInput("");
    alert.success(`Added "${clean}" to your custom units! Click "Save All Settings" below to persist.`);
  };

  const handleRemoveCustomUnit = (unitToRemove) => {
    const existing = form.customUnits || [];
    const updatedUnits = existing.filter((u) => u !== unitToRemove);
    setForm((prev) => ({ ...prev, customUnits: updatedUnits }));
  };

  // Keep form in sync when shopSettings updates from API
  useEffect(() => {
    if (shopSettings) {
      setForm((prev) => ({ ...prev, ...shopSettings }));
      setPreviewFormat(shopSettings.defaultPrinterType || "thermal");
    }
  }, [shopSettings]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const finalValue = type === "checkbox" ? checked : value;

    setForm((prev) => {
      const updated = { ...prev, [name]: finalValue };

      // Auto extract State Code & PAN if GSTIN entered
      if (name === "gstin") {
        const cleanGstin = value.trim().toUpperCase();
        if (cleanGstin.length >= 2) {
          const stateCodeCandidate = cleanGstin.slice(0, 2);
          const matchedState = INDIAN_STATES.find((s) => s.code === stateCodeCandidate);
          if (matchedState) {
            updated.stateCode = matchedState.code;
            updated.state = matchedState.name;
          }
        }
        if (cleanGstin.length >= 12) {
          updated.pan = cleanGstin.substring(2, 12);
        }
      }

      // If state changed from dropdown, sync state code
      if (name === "state") {
        const matched = INDIAN_STATES.find((s) => s.name === value);
        if (matched) {
          updated.stateCode = matched.code;
        }
      }

      return updated;
    });
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!form.storeName?.trim()) {
      alert.warning("Store name is required!");
      setActiveTab("store");
      return;
    }

    try {
      setSaving(true);
      await updateShopSettings(form);
      alert.success("Store profile, GST & Printer settings saved successfully!");
    } catch (err) {
      alert.error(err.message || "Could not save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <SettingsIcon size={22} />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Store & Printer Settings
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              SaaS Multi-Tenant
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure your shop profile, GST rates, Thermal (80mm/58mm) & A4 invoice layouts, and UPI payments.
          </p>
        </div>

        {/* Shop Tenant ID & Quick Save */}
        <div className="flex items-center gap-3">
          {user?.shop && (
            <div className="hidden sm:block text-right px-3.5 py-1.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                Tenant Shop ID
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                {user.shop}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary py-2.5 px-5 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20"
          >
            {saving ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-white/10 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("store")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "store"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Store size={15} />
          <span>1. Store Identity</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tax")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "tax"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FileText size={15} />
          <span>2. GST & Tax Setup</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("printer")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "printer"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Printer size={15} />
          <span>3. Thermal & A4 Printer</span>
          <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-[10px] font-mono">2 Types</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("payments")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "payments"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <QrCode size={15} />
          <span>4. UPI QR & Bank Setup</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pos")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "pos"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Sliders size={15} />
          <span>5. POS Billing Defaults</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("units")}
          className={`px-4 py-2.5 text-xs font-bold rounded-2xl flex items-center gap-2 transition shrink-0 ${
            activeTab === "units"
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/25"
              : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Scale size={15} />
          <span>6. Units Lookup (इकाइयाँ)</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* ========================================================================= */}
        {/* TAB 1: Store & Business Identity */}
        {/* ========================================================================= */}
        {activeTab === "store" && (
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <Store size={18} className="text-emerald-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  Store Profile & Location Details
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">Printed on bill headers and digital slips</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              {/* Store / Shop Name */}
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store / Shop Business Name *
                </label>
                <input
                  type="text"
                  name="storeName"
                  required
                  value={form.storeName || ""}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Mobile Point"
                  className="input"
                />
              </div>

              {/* Business Category */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Trade Category
                </label>
                <select
                  name="category"
                  value={form.category || "Kirana & General Store"}
                  onChange={handleChange}
                  className="input"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tagline */}
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tagline / Store Slogan
                </label>
                <input
                  type="text"
                  name="tagline"
                  value={form.tagline || ""}
                  onChange={handleChange}
                  placeholder="e.g. Aapki Apni Vishwasu Dukaan"
                  className="input"
                />
              </div>

              {/* Owner Full Name */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Owner / Merchant Full Name
                </label>
                <input
                  type="text"
                  name="ownerName"
                  value={form.ownerName || ""}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Kumar"
                  className="input"
                />
              </div>

              {/* Primary Contact Phone */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Store Phone *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={form.phone || ""}
                  onChange={handleChange}
                  placeholder="e.g. 7047752734"
                  className="input"
                />
              </div>

              {/* Alternate Phone / WhatsApp */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  WhatsApp Support / Alt Phone
                </label>
                <input
                  type="tel"
                  name="altPhone"
                  value={form.altPhone || ""}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                  className="input"
                />
              </div>

              {/* Official Email */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store Official Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email || ""}
                  onChange={handleChange}
                  placeholder="e.g. billing@shoppoint.com"
                  className="input"
                />
              </div>

              {/* Full Address */}
              <div className="sm:col-span-2 md:col-span-3">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store Street Address (Printed on Invoices & Thermal Receipts) *
                </label>
                <textarea
                  name="address"
                  rows={2}
                  value={form.address || ""}
                  onChange={handleChange}
                  placeholder="e.g. Shop No. 14, Main Market, Near Gandhi Chowk"
                  className="input py-2"
                ></textarea>
              </div>

              {/* City */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  City / Town
                </label>
                <input
                  type="text"
                  name="city"
                  value={form.city || ""}
                  onChange={handleChange}
                  placeholder="e.g. Noida / Lucknow"
                  className="input"
                />
              </div>

              {/* State */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  State (Jurisdiction for GST)
                </label>
                <select
                  name="state"
                  value={form.state || "Uttar Pradesh"}
                  onChange={handleChange}
                  className="input"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pincode & State Code */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pincode
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    maxLength={6}
                    value={form.pincode || ""}
                    onChange={handleChange}
                    placeholder="201301"
                    className="input font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    GST State Code
                  </label>
                  <input
                    type="text"
                    name="stateCode"
                    value={form.stateCode || "09"}
                    readOnly
                    className="input font-mono bg-slate-100 dark:bg-white/5 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: GST Tax Setup (CGST, SGST, IGST Rules) */}
        {/* ========================================================================= */}
        {activeTab === "tax" && (
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-teal-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  GSTIN Compliance & Tax Breakdown Rules
                </h2>
              </div>
              <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                Auto CGST + SGST vs IGST Calculation
              </span>
            </div>

            {/* GST Scheme Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  form.gstType === "regular"
                    ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-950 dark:text-emerald-200"
                    : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Regular GST Taxpayer</span>
                  <input
                    type="radio"
                    name="gstType"
                    value="regular"
                    checked={form.gstType === "regular"}
                    onChange={handleChange}
                    className="text-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Full tax invoice with detailed CGST (half) + SGST (half) or IGST. Input tax credit (ITC) allowed.
                </p>
              </label>

              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  form.gstType === "composition"
                    ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-950 dark:text-emerald-200"
                    : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Composition Scheme</span>
                  <input
                    type="radio"
                    name="gstType"
                    value="composition"
                    checked={form.gstType === "composition"}
                    onChange={handleChange}
                    className="text-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  "Bill of Supply" printed. 1% to 5% flat turnover tax. No tax charged directly to end customers.
                </p>
              </label>

              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  form.gstType === "unregistered"
                    ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-950 dark:text-emerald-200"
                    : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">Unregistered / Small Retail</span>
                  <input
                    type="radio"
                    name="gstType"
                    value="unregistered"
                    checked={form.gstType === "unregistered"}
                    onChange={handleChange}
                    className="text-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Retail Cash Memo / Estimates without GSTIN. Ideal for small local shops under ₹40L turnover limit.
                </p>
              </label>
            </div>

            {/* GSTIN, PAN, and Tax Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs pt-2">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  GSTIN Number (15 Digits)
                </label>
                <input
                  type="text"
                  name="gstin"
                  maxLength={15}
                  value={form.gstin || ""}
                  onChange={handleChange}
                  placeholder="09AAECR1234F1Z8"
                  className="input font-mono uppercase font-bold"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Format: 2 digits State Code + 10 digits PAN + Entity code + Z + Check digit
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Business PAN Number
                </label>
                <input
                  type="text"
                  name="pan"
                  maxLength={10}
                  value={form.pan || ""}
                  onChange={handleChange}
                  placeholder="AAECR1234F"
                  className="input font-mono uppercase"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default GST Slab for New Items
                </label>
                <select
                  name="defaultGstRate"
                  value={form.defaultGstRate ?? 18}
                  onChange={handleChange}
                  className="input font-bold"
                >
                  <option value={0}>0% (Exempt / Essential Groceries)</option>
                  <option value={5}>5% (CGST 2.5% + SGST 2.5%)</option>
                  <option value={12}>12% (CGST 6% + SGST 6%)</option>
                  <option value={18}>18% (CGST 9% + SGST 9% - Standard)</option>
                  <option value={28}>28% (CGST 14% + SGST 14% - Luxury/Auto)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tax Application Mode
                </label>
                <select
                  name="taxType"
                  value={form.taxType || "exclusive"}
                  onChange={handleChange}
                  className="input"
                >
                  <option value="exclusive">Tax Exclusive (Product Price + GST on top)</option>
                  <option value="inclusive">Tax Inclusive (MRP already includes GST)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  FSSAI Food License No. (Optional)
                </label>
                <input
                  type="text"
                  name="fssaiNumber"
                  value={form.fssaiNumber || ""}
                  onChange={handleChange}
                  placeholder="e.g. 10020051000123"
                  className="input font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Drug License No. (For Chemist / Pharmacy)
                </label>
                <input
                  type="text"
                  name="drugLicenseNumber"
                  value={form.drugLicenseNumber || ""}
                  onChange={handleChange}
                  placeholder="e.g. DL-20B-12948"
                  className="input font-mono"
                />
              </div>
            </div>

            {/* Informational GST Rule Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-white">
                <Percent size={16} className="text-emerald-500" />
                <span>How BillSaathi Calculates Taxes Automatically:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-400 text-[11px]">
                <li>
                  <strong>Intra-State Sale (Same State, e.g. {form.stateCode || "09"} {form.state || "Uttar Pradesh"}):</strong> Total GST splits equally into <strong>CGST (Central)</strong> and <strong>SGST (State)</strong>. For example, 18% GST splits into <strong>9% CGST + 9% SGST</strong>.
                </li>
                <li>
                  <strong>Inter-State Sale (Different State):</strong> Full 18% is applied as <strong>IGST (Integrated Tax)</strong>.
                </li>
                <li>
                  <strong>Composition Scheme:</strong> Tax breakup is hidden and replaced by Govt. mandated text: <em>"Composition taxable person, not eligible to collect tax on supplies"</em>.
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: Dual Printer Setup (Thermal & A4 Size) */}
        {/* ========================================================================= */}
        {activeTab === "printer" && (
          <div className="space-y-6 animate-fadeIn">
            {/* Printer Type Master Selector */}
            <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Printer size={18} className="text-amber-500" />
                  <span>Choose Your Default Receipt & Invoice Format</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  BillSaathi supports both fast counter thermal rolls and full A4/A5 laser tax invoices.
                </p>
              </div>

              {/* 2 Big Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Thermal POS Printer */}
                <div
                  onClick={() => {
                    setForm((p) => ({ ...p, defaultPrinterType: "thermal" }));
                    setPreviewFormat("thermal");
                  }}
                  className={`relative p-5 rounded-3xl border-2 cursor-pointer transition flex flex-col justify-between ${
                    form.defaultPrinterType === "thermal"
                      ? "border-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                      : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Receipt size={24} />
                      </span>
                      {form.defaultPrinterType === "thermal" && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
                          <Check size={13} /> Active Default
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        Thermal POS Slip (80mm / 58mm)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        High-speed checkout for busy retail counters, grocery stores, pharmacies & cafes. Supports USB, Bluetooth & WiFi thermal printers.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    <span>Paper: 80mm / 58mm Roll</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">15s Instant Print</span>
                  </div>
                </div>

                {/* 2. A4 Size Printer */}
                <div
                  onClick={() => {
                    setForm((p) => ({ ...p, defaultPrinterType: "a4" }));
                    setPreviewFormat("a4");
                  }}
                  className={`relative p-5 rounded-3xl border-2 cursor-pointer transition flex flex-col justify-between ${
                    form.defaultPrinterType === "a4"
                      ? "border-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                      : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                        <FileText size={24} />
                      </span>
                      {form.defaultPrinterType === "a4" && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
                          <Check size={13} /> Active Default
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        A4 / A5 Tax Invoice (Standard Sheet)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Professional full-page GST Tax Invoice with HSN summary tables, bank account details for NEFT/IMPS, terms, and signature stamp.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    <span>Paper: Standard A4 / A5</span>
                    <span className="text-blue-600 dark:text-blue-400 font-bold">GST Compliant</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customization Details for Both Formats */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Thermal Printer Specific Settings */}
              <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-white/5">
                  <Receipt size={16} className="text-amber-500" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                    Thermal Slip Customization
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Thermal Roll Paper Width
                    </label>
                    <select
                      name="thermalPaperWidth"
                      value={form.thermalPaperWidth || "80mm"}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value="80mm">80mm (Standard Desktop POS Thermal Printer)</option>
                      <option value="58mm">58mm (Handheld Mobile Bluetooth Mini Printer)</option>
                    </select>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="thermalShowQr"
                        checked={form.thermalShowQr ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print Instant Dynamic UPI QR on thermal slip
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="thermalShowCustomer"
                        checked={form.thermalShowCustomer ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print Customer Phone & Name on slip
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="thermalShowLogo"
                        checked={form.thermalShowLogo ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print Store Header Branding & Slogan
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Number of Copies per Print
                    </label>
                    <select
                      name="thermalCopies"
                      value={form.thermalCopies ?? 1}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value={1}>1 Copy (Customer Receipt only)</option>
                      <option value={2}>2 Copies (Customer Copy + Store Copy)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Thermal Bottom Greeting / Thank You Note
                    </label>
                    <input
                      type="text"
                      name="thermalFooterNote"
                      value={form.thermalFooterNote ?? form.footerNote ?? ""}
                      onChange={handleChange}
                      placeholder="e.g. Thank you! Please visit again. 🙏"
                      className="input"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-slate-700 dark:text-slate-300">
                        Thermal Terms & Return Policy (Printed at Down)
                      </label>
                      <span className="text-[10px] text-slate-400">1-click presets:</span>
                    </div>

                    {/* Quick Preset Buttons for Thermal */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, thermalTerms: THERMAL_TERMS_PRESETS.general }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-emerald-50 dark:bg-white/5 dark:hover:bg-emerald-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        🛒 Retail
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, thermalTerms: THERMAL_TERMS_PRESETS.electronics }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-emerald-50 dark:bg-white/5 dark:hover:bg-emerald-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        📱 Mobile
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, thermalTerms: THERMAL_TERMS_PRESETS.garments }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-emerald-50 dark:bg-white/5 dark:hover:bg-emerald-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        👕 Garments
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, thermalTerms: THERMAL_TERMS_PRESETS.pharmacy }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-emerald-50 dark:bg-white/5 dark:hover:bg-emerald-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        💊 Pharmacy
                      </button>
                    </div>

                    <textarea
                      name="thermalTerms"
                      rows={3}
                      value={form.thermalTerms ?? form.termsAndConditions ?? ""}
                      onChange={handleChange}
                      placeholder="* Goods once sold will not be returned without bill&#10;* Exchange within 7 days&#10;* No cash refund"
                      className="input py-2 font-mono text-[11px]"
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* A4 Printer Specific Settings */}
              <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-white/5">
                  <FileText size={16} className="text-blue-500" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                    A4 / A5 Tax Invoice Customization
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Page Dimensions
                      </label>
                      <select
                        name="a4PageSize"
                        value={form.a4PageSize || "A4"}
                        onChange={handleChange}
                        className="input"
                      >
                        <option value="A4">A4 (Full Page 210 x 297 mm)</option>
                        <option value="A5">A5 (Half Page 148 x 210 mm)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Invoice Accent Color
                      </label>
                      <select
                        name="a4ColorTheme"
                        value={form.a4ColorTheme || "emerald"}
                        onChange={handleChange}
                        className="input"
                      >
                        <option value="emerald">Emerald Green (Brand Modern)</option>
                        <option value="navy">Royal Navy Blue (Corporate)</option>
                        <option value="slate">Classic Slate Gray</option>
                        <option value="black">Carbon Monochrome</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="a4ShowBank"
                        checked={form.a4ShowBank ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print Bank Account & IFSC on A4 invoice footer
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="a4ShowTaxBreakup"
                        checked={form.a4ShowTaxBreakup ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Show Detailed CGST & SGST column table
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="a4ShowHsnSummary"
                        checked={form.a4ShowHsnSummary ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print HSN/SAC summary table at bottom
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        name="a4ShowSignature"
                        checked={form.a4ShowSignature ?? true}
                        onChange={handleChange}
                        className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300">
                        Print "Authorized Signatory / Seal" box
                      </span>
                    </label>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-slate-700 dark:text-slate-300">
                        A4 Detailed Terms & Conditions (At Down)
                      </label>
                      <span className="text-[10px] text-slate-400">1-click presets:</span>
                    </div>

                    {/* Quick Preset Buttons for A4 */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, a4Terms: A4_TERMS_PRESETS.standard }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-blue-50 dark:bg-white/5 dark:hover:bg-blue-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        📋 Standard GST
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, a4Terms: A4_TERMS_PRESETS.credit }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-blue-50 dark:bg-white/5 dark:hover:bg-blue-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        📦 Wholesale / Credit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, a4Terms: A4_TERMS_PRESETS.warranty }))
                        }
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 hover:bg-blue-50 dark:bg-white/5 dark:hover:bg-blue-500/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300"
                      >
                        🛡️ Warranty
                      </button>
                    </div>

                    <textarea
                      name="a4Terms"
                      rows={3}
                      value={form.a4Terms ?? form.termsAndConditions ?? ""}
                      onChange={handleChange}
                      placeholder="1. Goods once sold will not be taken back&#10;2. Interest @18% p.a. charged after due date&#10;3. Subject to local jurisdiction"
                      className="input py-2 text-[11px]"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Statutory GST Declaration (Printed on bottom left)
                    </label>
                    <input
                      type="text"
                      name="declaration"
                      value={
                        form.declaration ||
                        "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."
                      }
                      onChange={handleChange}
                      className="input text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      A4 Invoice Bottom Customer Care Note
                    </label>
                    <input
                      type="text"
                      name="a4FooterNote"
                      value={form.a4FooterNote ?? form.footerNote ?? ""}
                      onChange={handleChange}
                      placeholder="Thank you for your business! For queries, contact us at +91-7047752734"
                      className="input text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* LIVE PREVIEW: Receipt Bottom / Down Area */}
            <div className="bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={16} className="text-emerald-500" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                    Live Preview: How Bottom / Down Area Will Print
                  </h3>
                </div>
                <div className="flex items-center gap-1 bg-slate-200 dark:bg-white/10 p-1 rounded-xl text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewFormat("thermal")}
                    className={`px-3 py-1 rounded-lg transition ${
                      previewFormat === "thermal"
                        ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Thermal Slip Bottom
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFormat("a4")}
                    className={`px-3 py-1 rounded-lg transition ${
                      previewFormat === "a4"
                        ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    A4 Invoice Bottom
                  </button>
                </div>
              </div>

              {previewFormat === "thermal" ? (
                /* Thermal Preview Bottom Box */
                <div className="max-w-xs mx-auto bg-white text-slate-900 p-4 rounded-xl border border-slate-300 shadow-sm font-mono text-[10px] space-y-2">
                  <div className="border-t border-dashed border-slate-400 pt-2 text-center text-slate-500 italic">
                    --- Items & Grand Total: ₹1,250.00 ---
                  </div>

                  {/* Thermal Terms */}
                  <div className="border-t border-dashed border-slate-400 pt-2 space-y-0.5">
                    <p className="font-bold uppercase text-[9px] text-slate-900 font-sans tracking-wider">
                      Terms & Return Policy:
                    </p>
                    <p className="whitespace-pre-line text-slate-600 leading-tight">
                      {form.thermalTerms ||
                        "* Goods once sold will not be exchanged without bill.\n* Items can be exchanged within 7 days.\n* No cash refund."}
                    </p>
                  </div>

                  {/* Thermal Greeting Note */}
                  <div className="border-t border-dashed border-slate-400 pt-2 text-center">
                    <p className="font-bold text-slate-800 font-sans">
                      {form.thermalFooterNote ||
                        form.footerNote ||
                        "Thank you! Please visit again. 🙏"}
                    </p>
                    <p className="text-[8px] text-slate-400 uppercase tracking-widest pt-1">
                      * POWERED BY BILLSAATHI POS *
                    </p>
                  </div>
                </div>
              ) : (
                /* A4 Preview Bottom Box */
                <div className="bg-white text-slate-900 p-5 rounded-xl border border-slate-300 shadow-sm font-sans text-xs space-y-4">
                  <div className="border-t-2 border-slate-300 pt-2 flex justify-between font-bold text-sm">
                    <span>Taxable Total: ₹1,250.00</span>
                    <span className="text-emerald-700">INVOICE GRAND TOTAL: ₹1,475.00</span>
                  </div>

                  {/* 2-Column Declaration + Signatory */}
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-[10px]">
                    <div className="space-y-2">
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                        <span className="font-bold text-slate-900 uppercase block mb-0.5">
                          Declaration:
                        </span>
                        <p className="text-slate-600 leading-tight">
                          {form.declaration ||
                            "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="font-bold uppercase text-slate-900 block">
                          Terms & Conditions:
                        </span>
                        <p className="whitespace-pre-line text-slate-600 leading-relaxed font-mono text-[9px]">
                          {form.a4Terms ||
                            form.termsAndConditions ||
                            "1. Goods once sold will not be taken back without invoice.\n2. Interest @18% p.a. charged after due date.\n3. Subject to local jurisdiction."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between items-end text-right">
                      <span className="font-bold text-slate-900">
                        For {form.storeName || "My Store"}
                      </span>
                      <div className="border-t border-slate-400 w-44 text-center pt-1 text-slate-500 font-semibold text-[10px]">
                        Authorized Signatory / Seal
                      </div>
                    </div>
                  </div>

                  {/* Full-width Footer Message */}
                  <div className="pt-2 border-t border-slate-100 text-center text-[10px] text-slate-500 italic">
                    {form.a4FooterNote ||
                      form.footerNote ||
                      "Thank you for your business! For any service or warranty assistance, please retain this invoice."}
                  </div>
                </div>
              )}
            </div>

            {/* Sequence & Numbering */}
            <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                Invoice Numbering & Prefix System
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Invoice Prefix
                  </label>
                  <input
                    type="text"
                    name="invoicePrefix"
                    value={form.invoicePrefix || "BS-"}
                    onChange={handleChange}
                    placeholder="e.g. BS- or INV-2026-"
                    className="input font-mono font-bold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Sample Generated: <strong>{form.invoicePrefix || "BS-"}202611-1001</strong>
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Starting Number Sequence
                  </label>
                  <input
                    type="number"
                    name="invoiceStartingNumber"
                    value={form.invoiceStartingNumber ?? 1001}
                    onChange={handleChange}
                    className="input font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: Digital Payments (UPI QR & Bank Details) */}
        {/* ========================================================================= */}
        {activeTab === "payments" && (
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <QrCode size={18} className="text-violet-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  UPI Dynamic QR & Bank Account (For Invoices)
                </h2>
              </div>
              <span className="text-[11px] text-violet-600 dark:text-violet-400 font-semibold">
                Direct Settlement into Your Bank
              </span>
            </div>

            {/* UPI Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Merchant UPI ID (VPA) *
                </label>
                <input
                  type="text"
                  name="upiId"
                  value={form.upiId || ""}
                  onChange={handleChange}
                  placeholder="e.g. 7047752734@paytm or store@okhdfcbank"
                  className="input font-mono font-bold"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Used to generate dynamic UPI QR code on POS counter screen & printed receipts.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  UPI Payee / Beneficiary Name
                </label>
                <input
                  type="text"
                  name="upiName"
                  value={form.upiName || ""}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Kumar / Ramesh Mobile Point"
                  className="input"
                />
              </div>
            </div>

            {/* Bank Account Section */}
            <div className="pt-4 border-t border-slate-100 dark:border-white/5 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-slate-500" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">
                  Bank Details (Printed on A4 Invoice for NEFT / RTGS / IMPS)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    name="bankName"
                    value={form.bankName || ""}
                    onChange={handleChange}
                    placeholder="e.g. State Bank of India"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    name="bankAccountHolder"
                    value={form.bankAccountHolder || ""}
                    onChange={handleChange}
                    placeholder="e.g. Ramesh Mobile Point"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    name="bankAccountNumber"
                    value={form.bankAccountNumber || ""}
                    onChange={handleChange}
                    placeholder="e.g. 308941002345"
                    className="input font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    name="bankIfsc"
                    maxLength={11}
                    value={form.bankIfsc || ""}
                    onChange={handleChange}
                    placeholder="e.g. SBIN0001234"
                    className="input font-mono uppercase"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Branch Name & City
                  </label>
                  <input
                    type="text"
                    name="bankBranch"
                    value={form.bankBranch || ""}
                    onChange={handleChange}
                    placeholder="e.g. Sector 18 Branch, Noida"
                    className="input"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: POS Terminal Billing Defaults */}
        {/* ========================================================================= */}
        {activeTab === "pos" && (
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <Sliders size={18} className="text-emerald-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  POS Counter Terminal & Cashier Rules
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">High-speed checkout controls</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default Payment Mode at Checkout
                </label>
                <select
                  name="defaultPaymentMode"
                  value={form.defaultPaymentMode || "cash"}
                  onChange={handleChange}
                  className="input"
                >
                  <option value="cash">Cash (Auto focus amount tendered)</option>
                  <option value="upi">UPI QR (Instant dynamic QR code)</option>
                  <option value="card">Card (Debit/Credit swipe/POS)</option>
                  <option value="credit">Udhar / Khata (Customer Ledger)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  name="lowStockThreshold"
                  min={1}
                  value={form.lowStockThreshold ?? 5}
                  onChange={handleChange}
                  className="input"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Highlight items in red on POS screen when inventory falls below this quantity.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Maximum Staff Discount Allowed (%)
                </label>
                <input
                  type="number"
                  name="maxCashierDiscount"
                  min={0}
                  max={100}
                  value={form.maxCashierDiscount ?? 10}
                  onChange={handleChange}
                  className="input"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Staff cannot apply a higher discount percentage than this limit without admin approval.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="roundOffTotal"
                    checked={form.roundOffTotal ?? true}
                    onChange={handleChange}
                    className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">
                    Auto Round-Off Grand Total to nearest Rupee (e.g. ₹99.60 ➔ ₹100.00)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="enableScannerSound"
                    checked={form.enableScannerSound ?? true}
                    onChange={handleChange}
                    className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">
                    Play audio beep sound when Barcode is scanned successfully
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="allowCashierDiscount"
                    checked={form.allowCashierDiscount ?? true}
                    onChange={handleChange}
                    className="rounded text-emerald-500 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">
                    Allow cashiers to enter manual bill discounts
                  </span>
                </label>

                {/* Wholesale Billing Mode Master Toggle */}
                <div className="p-3.5 rounded-2xl border border-purple-200 dark:border-purple-800/40 bg-purple-50/70 dark:bg-purple-950/20 space-y-1.5 mt-2">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      name="enableWholesale"
                      checked={form.enableWholesale ?? (form.category?.toLowerCase().includes("wholesale") ?? false)}
                      onChange={handleChange}
                      className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                    />
                    <span className="text-purple-950 dark:text-purple-200 font-bold text-xs flex items-center gap-1.5">
                      <Boxes size={15} className="text-purple-600 dark:text-purple-400" />
                      <span>Enable Wholesale & Bulk Billing Mode (थोक बिलिंग मोड चालू करें)</span>
                    </span>
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-6 leading-relaxed">
                    अगर आप थोक माल (पेटी, बोरी, कार्टन) भी बेचते हैं, तो इसे चालू करें। इसे बंद रखने पर POS बिलिंग काउंटर बिल्कुल सादा खुदरा (Retail Only) रहेगा।
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: Units of Measurement Lookup (इकाई प्रबंधन) */}
        {/* ========================================================================= */}
        {activeTab === "units" && (
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <Scale size={18} className="text-emerald-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  Units of Measurement Lookup (दुकान की माप इकाइयाँ)
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">Manage standard & custom units across your inventory</span>
            </div>

            {/* Quick Add Custom Unit Form */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 space-y-3">
              <div>
                <h3 className="font-bold text-xs text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                  <Plus size={15} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Add New Custom Unit (नयी इकाई जोड़ें)</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  अगर आपकी दुकान में कोई खास इकाई इस्तेमाल होती है (जैसे थान, कट्टा, गट्ठा, कैरेट, लड़ी), तो यहाँ जोड़ें।
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newUnitInput}
                  onChange={(e) => setNewUnitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomUnit();
                    }
                  }}
                  placeholder="e.g. थान (Thaan), कट्टा (Katta), कैरेट (Carat), लड़ी (Ladi)"
                  className="input flex-1 font-semibold text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomUnit}
                  className="btn-primary py-2 px-5 text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20"
                >
                  <Plus size={14} />
                  <span>+ Add Custom Unit</span>
                </button>
              </div>

              {/* List of Custom Units Added by Store */}
              {Array.isArray(form.customUnits) && form.customUnits.length > 0 ? (
                <div className="pt-2 border-t border-emerald-200/50 dark:border-emerald-800/30">
                  <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block mb-2">
                    Your Store Custom Units ({form.customUnits.length}):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {form.customUnits.map((u) => (
                      <span
                        key={u}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-obsidian-900 border border-emerald-300 dark:border-emerald-700/60 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-xs"
                      >
                        <span>{u}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomUnit(u)}
                          className="text-slate-400 hover:text-rose-500 transition p-0.5 rounded"
                          title={`Remove ${u}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-center">
                  <p className="text-xs text-slate-400">
                    अभी कोई कस्टम इकाई नहीं जोड़ी गई है (तालिका खाली है)। यदि आपकी दुकान में कोई विशेष इकाई चलती है, तो ऊपर लिखकर जोड़ें।
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Save Action Bar */}
        <div className="flex items-center justify-between p-4 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <span>Changes will apply immediately across all POS counter terminals & invoices.</span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary py-2.5 px-6 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/25"
          >
            {saving ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            <span>{saving ? "Saving to Cloud..." : "Save All Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
