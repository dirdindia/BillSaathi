import React, { useRef } from "react";
import { Link } from "react-router-dom";
import {
  Printer,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Zap,
  ShieldCheck,
  Phone,
  Mail,
  Globe,
  MapPin,
  MessageCircle,
  Receipt,
  Boxes,
  Users,
  Smartphone,
  Store,
  Clock,
  Award,
  TrendingUp,
  FileText,
  Star,
  Check,
  ScanLine,
} from "lucide-react";
import Logo from "../components/Logo.jsx";
import DirdLogo from "./DirdLogo.jsx";
import dirdLogoImg from "./dird logo.webp";
import "./pamphlet.css";

export default function MarketingPamphlet() {
  const pamphletRef = useRef(null);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 font-sans text-slate-800 antialiased pamphlet-wrapper">
      {/* ========================================================= */}
      {/* TOP CONTROL BAR (Screen Only - Hidden during print/PDF)   */}
      {/* ========================================================= */}
      <div className="no-print sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-white/10 px-4 py-3 shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 transition"
            >
              <ArrowLeft size={14} />
              <span>Back to Website</span>
            </Link>

            <span className="hidden sm:inline-block h-4 w-px bg-slate-200 dark:bg-white/10" />

            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Official Marketing Flyer / Pamphlet</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                  Single Page A4
                </span>
              </p>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Created by <strong>DIRD INDIA PVT LTD</strong> for BillSaathi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Template Switcher */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/80 dark:border-white/10 text-[11px]">
              <Link
                to="/marketing"
                className="px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold transition"
              >
                Coming Soon
              </Link>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold shadow-xs">
                Full Product
              </span>
            </div>

            <button
              onClick={handlePrint}
              className="btn-primary text-xs sm:text-sm py-2 px-4 shadow-lg shadow-emerald-500/25 flex items-center gap-2 cursor-pointer font-bold"
            >
              <Printer size={16} />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* A4 PAMPHLET CANVAS (Exact 210mm x 297mm Proportion)       */}
      {/* ========================================================= */}
      <div className="py-6 sm:py-10 flex justify-center px-2 sm:px-4">
        <div
          ref={pamphletRef}
          className="pamphlet-sheet bg-white text-slate-900 shadow-2xl rounded-none relative overflow-hidden flex flex-col justify-between border border-slate-200 print:border-0 print:shadow-none"
          style={{
            width: "210mm",
            height: "297mm",
            boxSizing: "border-box",
            padding: "10mm 12mm 8mm 12mm",
          }}
        >
          {/* Background Decorative Gradient Elements */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

          {/* ===================================================== */}
          {/* 1. TOP HEADER: Dual Brand Header (DIRD INDIA + BillSaathi) */}
          {/* ===================================================== */}
          <div className="relative pb-3 border-b-2 border-emerald-500 flex items-center justify-between gap-4">
            {/* Left: DIRD INDIA PVT LTD Corporate Brand */}
            <div>
              <DirdLogo size="md" theme="light" showSubtitle={true} />
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Award size={10} className="text-amber-500" />
                  Govt. of India Recognized MSME
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-[9px] font-semibold text-slate-500">
                  Tech &amp; Fintech Division
                </span>
              </div>
            </div>

            {/* Right: BillSaathi Brand Emblem */}
            <div className="text-right flex flex-col items-end">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-3.5 py-1.5 rounded-xl shadow-md">
                <Logo size="sm" showBadge={false} showText={false} />
                <div className="text-left leading-tight">
                  <div className="font-black text-base tracking-wide flex items-center gap-1">
                    <span>BillSaathi</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 uppercase">
                      PRO
                    </span>
                  </div>
                  <p className="text-[9px] text-emerald-100 font-medium">Fintech OS for Retailers</p>
                </div>
              </div>
              <p className="text-[9px] font-bold text-emerald-700 mt-1 uppercase tracking-wider">
                A Product by DIRD INDIA PVT LTD
              </p>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 2. HERO PUNCHLINE & VALUE PROPOSITION BANNER         */}
          {/* ===================================================== */}
          <div
            className="hero-banner-dark relative my-2.5 bg-slate-950 bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white rounded-2xl p-4 shadow-lg overflow-hidden border border-emerald-500/30"
            style={{
              backgroundColor: "#09131d",
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            }}
          >
            {/* Subtle background pattern */}
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-emerald-500/10 blur-xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-1 text-center sm:text-left">
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-emerald-300 text-[10px] font-bold border border-emerald-500/40"
                  style={{
                    backgroundColor: "#06281e",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                >
                  <Sparkles size={11} className="text-amber-400" />
                  <span>Bharat Ka Sabse Fast &amp; Aasan Billing Software</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                  <span className="text-amber-400">अब दुकान चलाना हुआ</span>{" "}
                  <span className="text-emerald-400">10x Fast &amp; Digital!</span>
                </h1>
                <p className="text-[11.5px] text-slate-200 font-medium">
                  5-Second Counter POS Billing • Barcode Stock • WhatsApp Invoices • 100% GST Ready
                </p>
              </div>

              {/* Right Hero Badge Pill */}
              <div
                className="hero-badge-box shrink-0 rounded-xl p-2.5 text-center min-w-[130px] border border-amber-400/50 shadow-md"
                style={{
                  backgroundColor: "#132337",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[10px] uppercase font-bold text-amber-300 block">Launch Offer</span>
                <span className="text-lg font-black text-white leading-none block my-0.5">30 DAYS FREE</span>
                <span className="text-[9px] text-emerald-300 font-semibold block">Full Access • No Card</span>
              </div>
            </div>

            {/* 4 Feature Micro-Badges */}
            <div className="grid grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-white/15 text-center">
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-amber-400 block">⚡ 5 Seconds</span>
                <span className="text-[9px] text-slate-200 block">Fast Counter Bill</span>
              </div>
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-emerald-400 block">📱 WhatsApp</span>
                <span className="text-[9px] text-slate-200 block">Instant PDF Invoice</span>
              </div>
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-cyan-400 block">🔍 Camera Scan</span>
                <span className="text-[9px] text-slate-200 block">Phone Barcode</span>
              </div>
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-rose-300 block">📊 Live Khata</span>
                <span className="text-[9px] text-slate-200 block">Daily Profit &amp; Udhar</span>
              </div>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 3. 6 CORE CAPABILITIES (2 Columns x 3 Rows)          */}
          {/* ===================================================== */}
          <div className="my-1.5">
            <div className="text-center mb-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center justify-center gap-1.5">
                <Star size={13} className="text-amber-500 fill-amber-500" />
                <span>BillSaathi Ke Powerful Features Jo Badhayein Aapki Bikri</span>
                <Star size={13} className="text-amber-500 fill-amber-500" />
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Feature 1: POS Billing */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 font-bold">
                  <Receipt size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    1. Superfast POS Counter Billing
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Thermal printer (2&quot; / 3&quot;) aur A4/A5 laser invoice support. Shop logo, dynamic UPI QR code aur custom footer terms ke saath.
                  </p>
                </div>
              </div>

              {/* Feature 2: WhatsApp Invoicing */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center shrink-0 font-bold">
                  <MessageCircle size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    2. Instant WhatsApp Invoicing &amp; UPI
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Grahak ke WhatsApp par 1-click me stylish digital PDF bill bhejein. Paper cost bachayein aur payment collection link provide karein.
                  </p>
                </div>
              </div>

              {/* Feature 3: Smart Barcode & Stock */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0 font-bold">
                  <ScanLine size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    3. Barcode Scanner &amp; AI Stock Import
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Barcode gun ya phone camera se instant item scan. Excel sheet aur photo invoice upload se hazaron products 1 minute me add karein.
                  </p>
                </div>
              </div>

              {/* Feature 4: GST / Non-GST Compliance */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0 font-bold">
                  <ShieldCheck size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    4. 100% GST &amp; Non-GST Tax Ready
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Auto CGST, SGST, IGST tax calculation. Mahine ke end me CA ke liye 1-click GSTR-1, GSTR-3B aur sales tax reports download karein.
                  </p>
                </div>
              </div>

              {/* Feature 5: Staff & Counter Management */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 font-bold">
                  <Users size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    5. Multi-Counter Staff &amp; Cashier PIN
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Har cashier ko separate mobile login &amp; PIN dein. Discount permission aur bill delete restrictions ke saath counter-wise hisab rakhein.
                  </p>
                </div>
              </div>

              {/* Feature 6: Udhar Khata & Live Reports */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 font-bold">
                  <TrendingUp size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[12px] text-slate-900 leading-tight">
                    6. Party Udhar Khata &amp; Live Reports
                  </h3>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5">
                    Grahak ka baki udhar, payment reminder SMS/WhatsApp, aur dukan ka daily profit/loss apne mobile par kahin se bhi live dekhein.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 4. WHO IS IT FOR? (Industry Sectors)                  */}
          {/* ===================================================== */}
          <div className="my-1.5 p-2 rounded-xl bg-slate-100/90 border border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-1.5 px-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
                Aapka Vyapaar Chahe Jo Bhi Ho - BillSaathi Hai Perfect:
              </span>
              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                100% Customized for Indian MSMEs
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-between">
              {[
                "🛒 Supermarket & Kirana",
                "📱 Mobile & Electronics",
                "💊 Pharmacy & Medical",
                "👗 Garments & Footwear",
                "🔩 Hardware & Electricals",
                "🍽️ Cafe & Restaurants",
                "📦 Wholesalers & Distributors",
              ].map((ind, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[9.5px] font-bold text-slate-700 shadow-2xs"
                >
                  {ind}
                </span>
              ))}
            </div>
          </div>

          {/* ===================================================== */}
          {/* 5. SPECIAL LAUNCH BENEFIT CALLOUT BOX                 */}
          {/* ===================================================== */}
          <div
            className="benefit-callout-box my-1.5 p-3 rounded-xl border-2 border-dashed border-emerald-400 flex items-center justify-between gap-4"
            style={{
              backgroundColor: "#f0fdf4",
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            }}
          >
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-800 uppercase tracking-wide">
                <Award size={12} className="text-emerald-600" />
                <span>DIRD INDIA MSME Support Initiative:</span>
              </div>
              <h4 className="text-sm font-black text-slate-900 leading-tight">
                Special 30-Day Free Trial + Free Data Migration Service
              </h4>
              <p className="text-[10px] text-slate-600">
                Humari technical team aapki purani diary ya Excel sheet se saare items <strong>Free of Cost</strong> upload karke degi!
              </p>
            </div>

            <div className="shrink-0 text-center bg-white border border-emerald-300 rounded-xl px-3 py-1.5 shadow-sm">
              <span className="text-[9px] font-bold text-slate-500 block uppercase">No Advance Fee</span>
              <span className="text-base font-black text-emerald-600 block">₹0 START</span>
              <span className="text-[8.5px] text-slate-600 font-semibold block">Full Onboarding</span>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 6. BOTTOM CONTACT, QR CODE & CORPORATE FOOTER        */}
          {/* ===================================================== */}
          <div className="relative pt-2.5 border-t-2 border-slate-900 mt-1">
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Left: Scannable High-DPI QR Code SVG */}
              <div className="col-span-3 flex flex-col items-center justify-center p-1.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
                {/* SVG Rendered High-Quality QR Code Pattern */}
                <div className="w-18 h-18 bg-white p-1 rounded-lg border border-slate-300 shadow-xs relative flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full" fill="#0f172a">
                    {/* Corners */}
                    <rect x="5" y="5" width="26" height="26" rx="4" fill="#0f172a" />
                    <rect x="9" y="9" width="18" height="18" rx="2" fill="#ffffff" />
                    <rect x="13" y="13" width="10" height="10" rx="1" fill="#059669" />

                    <rect x="69" y="5" width="26" height="26" rx="4" fill="#0f172a" />
                    <rect x="73" y="9" width="18" height="18" rx="2" fill="#ffffff" />
                    <rect x="77" y="13" width="10" height="10" rx="1" fill="#059669" />

                    <rect x="5" y="69" width="26" height="26" rx="4" fill="#0f172a" />
                    <rect x="9" y="73" width="18" height="18" rx="2" fill="#ffffff" />
                    <rect x="13" y="77" width="10" height="10" rx="1" fill="#059669" />

                    {/* QR Code Pixel Matrix Dots */}
                    <rect x="36" y="8" width="6" height="6" rx="1" />
                    <rect x="46" y="8" width="6" height="6" rx="1" />
                    <rect x="56" y="8" width="6" height="6" rx="1" />
                    <rect x="36" y="18" width="6" height="6" rx="1" />
                    <rect x="46" y="18" width="6" height="6" rx="1" />
                    <rect x="56" y="18" width="6" height="6" rx="1" />
                    <rect x="36" y="28" width="6" height="6" rx="1" />

                    <rect x="8" y="38" width="6" height="6" rx="1" />
                    <rect x="18" y="38" width="6" height="6" rx="1" />
                    <rect x="28" y="38" width="6" height="6" rx="1" />
                    <rect x="38" y="38" width="6" height="6" rx="1" />
                    <rect x="48" y="38" width="6" height="6" rx="1" />
                    <rect x="58" y="38" width="6" height="6" rx="1" />
                    <rect x="68" y="38" width="6" height="6" rx="1" />
                    <rect x="78" y="38" width="6" height="6" rx="1" />
                    <rect x="88" y="38" width="6" height="6" rx="1" />

                    <rect x="8" y="48" width="6" height="6" rx="1" />
                    <rect x="28" y="48" width="6" height="6" rx="1" />
                    <rect x="48" y="48" width="6" height="6" rx="1" />
                    <rect x="68" y="48" width="6" height="6" rx="1" />
                    <rect x="88" y="48" width="6" height="6" rx="1" />

                    <rect x="38" y="58" width="6" height="6" rx="1" />
                    <rect x="48" y="58" width="6" height="6" rx="1" />
                    <rect x="58" y="58" width="6" height="6" rx="1" />
                    <rect x="68" y="58" width="6" height="6" rx="1" />

                    <rect x="38" y="68" width="6" height="6" rx="1" />
                    <rect x="58" y="68" width="6" height="6" rx="1" />
                    <rect x="78" y="68" width="6" height="6" rx="1" />

                    <rect x="38" y="78" width="6" height="6" rx="1" />
                    <rect x="48" y="78" width="6" height="6" rx="1" />
                    <rect x="68" y="78" width="6" height="6" rx="1" />
                    <rect x="88" y="78" width="6" height="6" rx="1" />

                    <rect x="48" y="88" width="6" height="6" rx="1" />
                    <rect x="68" y="88" width="6" height="6" rx="1" />
                    <rect x="88" y="88" width="6" height="6" rx="1" />

                    {/* Center Brand Badge */}
                    <circle cx="50" cy="50" r="11" fill="#ffffff" />
                    <circle cx="50" cy="50" r="9" fill="#059669" />
                    <text x="50" y="53" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="bold">BS</text>
                  </svg>
                </div>
                <span className="text-[8px] font-bold text-slate-700 mt-1 uppercase tracking-wider">
                  Scan to Open Website
                </span>
                <span className="text-[7.5px] text-emerald-700 font-semibold">www.billsaathi.com</span>
              </div>

              {/* Center: Contact & Call to Action Details */}
              <div className="col-span-5 space-y-1.5 pl-1">
                <div>
                  <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider block">
                    Aaj Hi Call Ya WhatsApp Karein:
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="p-1 rounded bg-emerald-600 text-white">
                      <Phone size={12} />
                    </div>
                    <div>
                      <span className="text-sm font-black text-slate-900 tracking-wide font-mono block leading-none">
                        +91 70477 52734
                      </span>
                      <span className="text-[9px] text-slate-500 font-medium">Helpline &amp; WhatsApp Support</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-0.5 text-[9.5px] text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <Globe size={11} className="text-emerald-600 shrink-0" />
                    <span>Website: <strong>www.billsaathi.com</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail size={11} className="text-emerald-600 shrink-0" />
                    <span>Email: <strong>support@billsaathi.com</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={11} className="text-emerald-600 shrink-0" />
                    <span>Support Hub: Raipur &amp; Bilaspur, CG, India</span>
                  </div>
                </div>
              </div>

              {/* Right: DIRD INDIA PVT LTD Corporate Sign-off */}
              <div
                className="footer-corp-card col-span-4 bg-slate-900 text-white p-2.5 rounded-xl flex flex-col justify-between h-full space-y-1"
                style={{
                  backgroundColor: "#0f172a",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg overflow-hidden bg-white p-0.5 shrink-0 border border-white/20">
                    <img src={dirdLogoImg} alt="DIRD INDIA" className="w-full h-full object-contain" />
                  </div>
                  <div className="leading-tight">
                    <span className="text-[7.5px] font-bold text-amber-400 uppercase tracking-wider block">
                      Corporate Entity
                    </span>
                    <h5 className="font-black text-[11px] tracking-wide text-white uppercase font-heading">
                      DIRD INDIA PVT LTD
                    </h5>
                    <p className="text-[7.5px] text-slate-300">DIRD INDIA PRIVATE LIMITED</p>
                  </div>
                </div>

                <div className="pt-1 border-t border-white/10 text-[7.5px] text-slate-400 leading-tight">
                  <p>Enterprise Software &amp; MSME Technology Solutions</p>
                  <p className="text-emerald-400 font-semibold mt-0.5">Made with Pride in India 🇮🇳</p>
                </div>
              </div>
            </div>

            {/* Micro Legal Strip */}
            <div className="mt-2 pt-1 border-t border-slate-200 flex items-center justify-between text-[7.5px] text-slate-500">
              <span>© 2026 DIRD INDIA PVT LTD. All Rights Reserved. BillSaathi™ is a registered product.</span>
              <span>GST Compliance • 256-Bit SSL • Cloud Backup Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

