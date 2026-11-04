import React, { useRef } from "react";
import { Link } from "react-router-dom";
import {
  Printer,
  ArrowLeft,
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
  Award,
  TrendingUp,
  Star,
  Rocket,
  Clock,
  ScanLine,
  BellRing,
  Gift,
  CheckCircle2,
} from "lucide-react";
import Logo from "../components/Logo.jsx";
import DirdLogo from "./DirdLogo.jsx";
import dirdLogoImg from "./dird logo.webp";
import "./pamphlet.css";

export default function ComingSoonPamphlet() {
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
                <span>Pre-Launch Marketing Pamphlet</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20 flex items-center gap-1">
                  <Rocket size={11} />
                  <span>COMING SOON</span>
                </span>
              </p>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Created by <strong>DIRD INDIA PVT LTD</strong> for BillSaathi Pre-Launch Buzz
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Template Switcher */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-200/70 dark:bg-white/5 border border-slate-300/80 dark:border-white/10 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold flex items-center gap-1 shadow-xs">
                <Rocket size={11} />
                <span>Coming Soon</span>
              </span>
              <Link
                to="/marketing/full"
                className="px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold transition"
              >
                Full Product
              </Link>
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
      <div className="py-0 sm:py-0 flex justify-center px-2 sm:px-4">
        <div
          ref={pamphletRef}
          className="pamphlet-sheet bg-white text-slate-900 shadow-2xl rounded-none relative overflow-hidden flex flex-col justify-between border border-slate-200 print:border-0 print:shadow-none"
          style={{
            width: "210mm",
            height: "297mm",
            boxSizing: "border-box",
            padding: "9.5mm 12mm 8mm 12mm",
          }}
        >
          {/* Subtle Background Glow Accents */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

          {/* ===================================================== */}
          {/* 1. TOP HEADER: DIRD INDIA PVT LTD + BillSaathi PRE-LAUNCH */}
          {/* ===================================================== */}
          <div className="relative pb-2.5 border-b-2 border-slate-900 flex items-center justify-between gap-4">
            {/* Left: DIRD INDIA PVT LTD Brand */}
            <div>
              <DirdLogo size="md" theme="light" showSubtitle={true} />
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Award size={10} className="text-amber-500" />
                  Govt. of India Recognized MSME
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-[9px] font-semibold text-slate-500">
                  Tech &amp; Enterprise Division
                </span>
              </div>
            </div>

            {/* Right: BillSaathi Pre-Launch Emblem */}
            <div className="text-right flex flex-col items-end">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-slate-900 to-slate-800 text-white px-3 py-1.5 rounded-xl shadow-md border border-amber-500/30">
                <Logo size="sm" showBadge={false} showText={false} />
                <div className="text-left leading-tight">
                  <div className="font-black text-base tracking-wide flex items-center gap-1.5">
                    <span>BillSaathi</span>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 uppercase tracking-wider flex items-center gap-0.5">
                      <Rocket size={9} />
                      SOON
                    </span>
                  </div>
                  <p className="text-[8.5px] text-emerald-400 font-semibold">Under Active Development</p>
                </div>
              </div>
              <p className="text-[8.5px] font-bold text-slate-600 mt-1 uppercase tracking-wider">
                An Innovation by DIRD INDIA PVT LTD
              </p>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 2. COMING SOON HERO BANNER                            */}
          {/* ===================================================== */}
          <div
            className="hero-banner-dark relative my-2 bg-slate-950 bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white rounded-2xl p-4 shadow-lg overflow-hidden border border-amber-500/30"
            style={{
              backgroundColor: "#09131d",
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            }}
          >
            {/* Glow effect */}
            <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-emerald-500/15 to-transparent pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-1.5 text-center sm:text-left">
                {/* Glowing Launch Badge */}
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-slate-900 text-amber-300 text-[10px] font-black border border-amber-400/50 uppercase tracking-wider"
                  style={{
                    backgroundColor: "#162335",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                >
                  <Rocket size={12} className="text-amber-400" />
                  <span>🚀 LAUNCHING SOON ACROSS INDIA</span>
                </div>

                <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                  <span className="text-amber-400">दुकानदारों के लिए आ रहा है</span>{" "}
                  <span className="text-white">सबसे आधुनिक</span>{" "}
                  <span className="text-emerald-400">AI Billing OS!</span>
                </h1>

                <p className="text-[11px] text-slate-200 font-medium max-w-lg leading-relaxed">
                  BillSaathi™ Bharat ke MSMEs aur retailers ke liye banaya ja raha hai. 
                  Superfast billing, WhatsApp invoices, camera barcode scanning aur auto GST ab sabke liye aasan hoga!
                </p>
              </div>

              {/* VIP Early Access Card */}
              <div
                className="hero-badge-box shrink-0 rounded-xl p-2.5 text-center min-w-[135px] border border-amber-400/50 shadow-inner"
                style={{
                  backgroundColor: "#132337",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[9px] uppercase font-bold text-amber-300 block tracking-wider">
                  Pre-Book Today
                </span>
                <span className="text-lg font-black text-white leading-none block my-1">
                  VIP ACCESS
                </span>
                <span
                  className="text-[9px] text-emerald-300 font-bold block px-1.5 py-0.5 rounded-md border border-emerald-500/30"
                  style={{
                    backgroundColor: "#063223",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                >
                  7 DAYS FREE + 50% OFF
                </span>
              </div>
            </div>

            {/* 4 Feature Micro Badges */}
            <div className="grid grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-white/15 text-center">
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-amber-400 block">⚡ 5-Sec POS</span>
                <span className="text-[8.5px] text-slate-200 block">Superfast Counter Bill</span>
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
                <span className="text-[8.5px] text-slate-200 block">Instant PDF Invoice</span>
              </div>
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-cyan-400 block">🔍 AI Barcode</span>
                <span className="text-[8.5px] text-slate-200 block">Phone Camera Scan</span>
              </div>
              <div
                className="hero-micro-badge rounded-lg py-1 px-1 border border-white/10"
                style={{
                  backgroundColor: "#112030",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
              >
                <span className="text-[11px] font-black text-rose-300 block">📈 Cloud Sync</span>
                <span className="text-[8.5px] text-slate-200 block">Live Sales On Mobile</span>
              </div>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 3. WHAT'S COMING? (6 Feature Preview Grid)            */}
          {/* ===================================================== */}
          <div className="my-1">
            <div className="text-center mb-1.5">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center justify-center gap-1.5">
                <Sparkles size={13} className="text-amber-500" />
                <span>Under Development: BillSaathi Ke Revolutionary Features</span>
                <Sparkles size={13} className="text-amber-500" />
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Feature 1: POS Billing */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 font-bold">
                  <Receipt size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      1. 5-Second Superfast POS Billing
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Thermal printer (2&quot;/3&quot;) aur Laser A4 bill support. Store logo, dynamic UPI QR code aur instant checkout.
                  </p>
                </div>
              </div>

              {/* Feature 2: WhatsApp Invoicing */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center shrink-0 font-bold">
                  <MessageCircle size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      2. Automated WhatsApp Invoicing
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-green-100 text-green-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Har grahak ko WhatsApp par digital PDF bill automatically send hoga. Paper printing ka kharcha bachega.
                  </p>
                </div>
              </div>

              {/* Feature 3: Smart Barcode */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0 font-bold">
                  <ScanLine size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      3. AI Camera Barcode &amp; Excel Import
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Bina mehange barcode scanner ke, mobile camera se item scan karein. Excel sheet se hazaron product ek baar me import honge.
                  </p>
                </div>
              </div>

              {/* Feature 4: GST Compliance */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0 font-bold">
                  <ShieldCheck size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      4. 100% GST &amp; Non-GST Tax Ready
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Auto CGST, SGST, IGST tax calculation. Mahine ke ant me CA ko dene ke liye 1-click GSTR-1 aur GSTR-3B Excel reports.
                  </p>
                </div>
              </div>

              {/* Feature 5: Multi-Staff Counter */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 font-bold">
                  <Users size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      5. Cashier Staff PIN &amp; Permissions
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Har staff member ko alag mobile login ID aur PIN milega. Discount dene ya bill delete karne par poora control rahega.
                  </p>
                </div>
              </div>

              {/* Feature 6: Udhar Khata & Mobile Reports */}
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex gap-2.5 items-start">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 font-bold">
                  <TrendingUp size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-[11.5px] text-slate-900 leading-tight">
                      6. Party Udhar Khata &amp; Live Reports
                    </h3>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 uppercase shrink-0">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-600 leading-snug mt-0.5">
                    Grahak ka baki udhar aur payment reminder direct WhatsApp par. Apne mobile se dukan ka live profit-loss dekhein.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 4. TARGET BUSINESSES STRIP                           */}
          {/* ===================================================== */}
          <div className="my-1 p-2 rounded-xl bg-slate-100/90 border border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-1 px-1">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-700">
                In Sabhi Vyapaaron Ke Liye Design Kiya Ja Raha Hai:
              </span>
              <span className="text-[8.5px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Pre-Launch Registration Open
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
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[9px] font-bold text-slate-700 shadow-2xs"
                >
                  {ind}
                </span>
              ))}
            </div>
          </div>

          {/* ===================================================== */}
          {/* 5. PRE-REGISTRATION VIP OFFER BOX                     */}
          {/* ===================================================== */}
          <div
            className="benefit-callout-box my-1 p-2.5 rounded-xl border-2 border-dashed border-amber-500/80 flex items-center justify-between gap-4"
            style={{
              backgroundColor: "#fffdf0",
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            }}
          >
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[9.5px] font-black text-amber-800 uppercase tracking-wide">
                <Gift size={12} className="text-amber-600" />
                <span>DIRD INDIA Early Bird VIP Benefit:</span>
              </div>
              <h4 className="text-[13px] font-black text-slate-900 leading-tight">
                Pehle 1,000 Shopkeepers Ko Milega 30 Days Free VIP Trial + 50% Lifetime Discount!
              </h4>
              <p className="text-[9.5px] text-slate-600">
                Launch ke samay humari tech team aapki dukan par aakar ya remote support se <strong>Free Excel &amp; Bill Setup</strong> karke degi.
              </p>
            </div>

            <div className="shrink-0 text-center bg-white border border-amber-300 rounded-xl px-3 py-1.5 shadow-sm">
              <span className="text-[8.5px] font-bold text-amber-600 block uppercase">Pre-Book</span>
              <span className="text-base font-black text-slate-900 block">₹0 ADVANCE</span>
              <span className="text-[8px] text-emerald-600 font-bold block">100% Risk Free</span>
            </div>
          </div>

          {/* ===================================================== */}
          {/* 6. BOTTOM CONTACT, QR CODE & CORPORATE FOOTER        */}
          {/* ===================================================== */}
          <div className="relative pt-2 border-t-2 border-slate-900 mt-0.5">
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Left: Pre-Registration QR Code */}
              <div className="col-span-3 flex flex-col items-center justify-center p-1.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
                <div className="w-17 h-17 bg-white p-1 rounded-lg border border-slate-300 shadow-xs relative flex items-center justify-center">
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

                    {/* QR Matrix */}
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

                    {/* Center Launch Badge */}
                    <circle cx="50" cy="50" r="11" fill="#ffffff" />
                    <circle cx="50" cy="50" r="9" fill="#F59E0B" />
                    <text x="50" y="53" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="black">VIP</text>
                  </svg>
                </div>
                <span className="text-[7.5px] font-bold text-slate-800 mt-1 uppercase tracking-wider">
                  Scan to Join Waitlist
                </span>
                <span className="text-[7.5px] text-emerald-700 font-semibold">www.billsaathi.com</span>
              </div>

              {/* Center: Pre-Booking Helpline */}
              <div className="col-span-5 space-y-1 pl-1">
                <div>
                  <span className="text-[9.5px] font-black uppercase text-amber-700 tracking-wider block">
                    Pre-Book Karne Ke Liye Call / WhatsApp:
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="p-1 rounded bg-amber-500 text-slate-950 font-bold">
                      <Phone size={12} />
                    </div>
                    <div>
                      <span className="text-sm font-black text-slate-900 tracking-wide font-mono block leading-none">
                        +91 70477 52734
                      </span>
                      <span className="text-[8.5px] text-slate-500 font-medium">Pre-Launch VIP Helpline &amp; WhatsApp</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-0.5 text-[9px] text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <Globe size={11} className="text-emerald-600 shrink-0" />
                    <span>Website: <strong>www.billsaathi.com</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail size={11} className="text-emerald-600 shrink-0" />
                    <span>Email: <strong>launch@dirdindia.com</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={11} className="text-emerald-600 shrink-0" />
                    <span>R&amp;D Hub: Raipur &amp; Bilaspur, CG, India</span>
                  </div>
                </div>
              </div>

              {/* Right: DIRD INDIA PVT LTD Corporate Card with Logo */}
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
                      Enterprise Innovation
                    </span>
                    <h5 className="font-black text-[11px] tracking-wide text-white uppercase font-heading">
                      DIRD INDIA PVT LTD
                    </h5>
                    <p className="text-[7.5px] text-slate-300">DIRD INDIA PRIVATE LIMITED</p>
                  </div>
                </div>

                <div className="pt-1 border-t border-white/10 text-[7px] text-slate-400 leading-tight">
                  <p>Enterprise Software &amp; MSME Technology Solutions</p>
                  <p className="text-emerald-400 font-semibold mt-0.5">Made with Pride in India 🇮🇳</p>
                </div>
              </div>
            </div>

            {/* Micro Legal Strip */}
            <div className="mt-1.5 pt-1 border-t border-slate-200 flex items-center justify-between text-[7.5px] text-slate-500">
              <span>© 2026 DIRD INDIA PVT LTD. All Rights Reserved. BillSaathi™ is a registered product under development.</span>
              <span>Pre-Launch VIP Edition • 100% Cloud Security Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
