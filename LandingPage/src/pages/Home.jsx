import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import ShopRegisterForm from "../components/ShopRegisterForm.jsx";
import {
  BRAND,
  TAGLINE,
  SUBTITLE,
  heroStats,
  stats,
  features,
  steps,
  industries,
  plans,
  faqs,
  testimonials,
  trustLogos,
} from "../data/siteData.js";
import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Zap,
  TrendingUp,
  Receipt,
  Boxes,
  MessageSquareShare,
  Users2,
  BarChart3,
  Star,
  ChevronDown,
  ChevronUp,
  QrCode,
  Smartphone,
  Laptop,
  Check,
  Send,
  Printer,
  FileCheck,
  Clock,
  Play,
  Share2,
  ShoppingBag,
  Building2,
  Lock,
  Plus,
  Minus,
  CreditCard,
  ScanLine,
  Eye,
  Store,
} from "lucide-react";

// Flagship trade scenarios with high-resolution imagery for the Hero Section
const heroTrades = [
  {
    id: "retail",
    tab: "Supermarket & Kirana",
    title: "High-Speed Counter POS & Barcode",
    desc: "15-second billing with automated weighing scale integration, barcode scanning, and instant WhatsApp PDF dispatch.",
    image: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=900&auto=format&fit=crop&q=80",
    badge: "15-Sec Checkout",
    metric: "3x Faster Lines",
    tagline: "Sharma Mega Mart, Raipur",
    product: { name: "Basmati Rice 25kg + Fortune Oil 5L", price: 2740, gst: "5% GST Included" },
  },
  {
    id: "textile",
    tab: "Apparel & Fashion",
    title: "Size, Color & Variant Matrix Slabs",
    desc: "Handle wholesale vs retail price slabs, garment barcode tags, and automated customer ledger with ease.",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&auto=format&fit=crop&q=80",
    badge: "Variant Matrix",
    metric: "Zero Stock Loss",
    tagline: "Mehta Sarees & Menswear, Surat",
    product: { name: "Designer Linen Fabric (Roll 50m)", price: 4800, gst: "5% GST Included" },
  },
  {
    id: "pharmacy",
    tab: "Medical & Pharmacy",
    title: "Batch & Expiry Date Safeguard",
    desc: "Never sell expired medicines again. Automated batch tracking, drug license logs, and doctor prescription records.",
    image: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=900&auto=format&fit=crop&q=80",
    badge: "Batch Tracking",
    metric: "100% Compliant",
    tagline: "Apollo Medicos Network, Pune",
    product: { name: "Healthcare Supplies & Antibiotics Batch #902", price: 1650, gst: "12% GST Included" },
  },
  {
    id: "electronics",
    tab: "Mobile & Electronics",
    title: "Serial & IMEI Number Automation",
    desc: "Track manufacturer warranty, serial numbers, customer EMI calculation, and repair job-sheets effortlessly.",
    image: "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=900&auto=format&fit=crop&q=80",
    badge: "IMEI Tracking",
    metric: "Warranty Logged",
    tagline: "Galaxy Mobile World, Bengaluru",
    product: { name: "Smart Device 5G (IMEI #3589210)", price: 14999, gst: "18% GST Included" },
  },
];

// Background images slideshow for "Smart Billing. Simple Business." hero section
const heroBackgrounds = [
  { src: "/hero-bg.jpg", title: "POS Billing Counter", label: "Smart POS & Payments" },
  { src: "/supermarket.jpg", title: "Supermarket & Retail", label: "Kirana & Retail Supermarket" },
  { src: "/retail-fashion.jpg", title: "Garments & Textiles", label: "Apparel & Boutique" },
  { src: "/pharmacy.jpg", title: "Pharmacy & Healthcare", label: "Medical & Healthcare" },
  { src: "/electronics.jpg", title: "Electronics & Mobile", label: "Electronics & Mobile Store" },
];

export default function Home() {
  // Hero active trade tab
  const [activeHeroTrade, setActiveHeroTrade] = useState(0);
  // Auto-rotate hero trade tab every 6 seconds if user doesn't click
  const [autoRotate, setAutoRotate] = useState(true);

  // Background image index for "Smart Billing. Simple Business." section (changes every 3 sec)
  const [bgIndex, setBgIndex] = useState(0);

  // Rotate hero background images every 3 seconds per user instruction
  useEffect(() => {
    const bgTimer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % heroBackgrounds.length);
    }, 3000);
    return () => clearInterval(bgTimer);
  }, []);

  // Live bill items
  const [cartItems, setCartItems] = useState([
    { id: 1, name: "Basmati Rice 25kg", price: 1850, gst: 5, qty: 1 },
    { id: 2, name: "Fortune Oil 5L", price: 890, gst: 5, qty: 1 },
  ]);
  const [whatsappSent, setWhatsappSent] = useState(false);
  const [printPreview, setPrintPreview] = useState(false);

  // Pricing toggle (monthly vs yearly)
  const [isYearly, setIsYearly] = useState(true);

  // FAQ accordion open index
  const [openFaq, setOpenFaq] = useState(0);

  // Calculate live totals
  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);
  const tax = cartItems.reduce((acc, item) => acc + (item.price * item.qty * item.gst) / 100, 0);
  const grandTotal = subtotal + tax;

  const updateQty = (id, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const addItem = (name, price, gst) => {
    setCartItems((prev) => [...prev, { id: Date.now(), name, price, gst, qty: 1 }]);
  };

  useEffect(() => {
    if (!autoRotate) return;
    const interval = setInterval(() => {
      setActiveHeroTrade((prev) => (prev + 1) % heroTrades.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [autoRotate]);

  const currentTrade = heroTrades[activeHeroTrade];

  const renderFeatureIcon = (iconName) => {
    const props = { className: "h-6 w-6 text-brand-500 dark:text-brand-400" };
    switch (iconName) {
      case "Receipt":
        return <Receipt {...props} />;
      case "Boxes":
        return <Boxes {...props} />;
      case "MessageSquareShare":
        return <MessageSquareShare {...props} />;
      case "Users2":
        return <Users2 {...props} />;
      case "BarChart3":
        return <BarChart3 {...props} />;
      case "ShieldCheck":
        return <ShieldCheck {...props} />;
      default:
        return <Sparkles {...props} />;
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* =========================================================================
          HERO SECTION: FEATURING VISIBLE COMMERCE BACKGROUND WITH ZOOM-IN ANIMATION
          Requested by user: "Smart Billing. Simple Business." section with zoom-in background image
      ========================================================================= */}
      <section className="relative pt-6 pb-20 sm:pt-10 sm:pb-28 lg:pt-12 lg:pb-32 overflow-hidden">
        <div className="container-x">
          {/* Main Hero Header Card with Zoom-in Background Image */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 px-6 py-16 sm:px-12 sm:py-24 text-center shadow-2xl dark:border-white/15">
            {/* The Zooming Background Image Layer (Guaranteed visible at z-0 with 3-second cycle) */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
              {heroBackgrounds.map((bg, idx) => (
                <img
                  key={bg.src}
                  src={bg.src}
                  alt={bg.title}
                  className={`absolute inset-0 h-full w-full object-cover object-center will-change-transform transition-opacity duration-1000 ease-in-out ${
                    bgIndex === idx ? "opacity-85 sm:opacity-90 animate-heroZoom" : "opacity-0"
                  }`}
                  onError={(e) => {
                    e.currentTarget.src = "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=1600&auto=format&fit=crop&q=80";
                  }}
                />
              ))}

              {/* Sleek gradient overlay: preserves vivid photo visibility while keeping text razor-sharp */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/65" />
              {/* Subtle emerald ambient radial glow */}
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-[700px] rounded-full bg-brand-500/20 blur-[100px]" />

              {/* Live pill indicator showing current scene */}
              <div className="absolute top-4 right-4 z-10 hidden sm:flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold text-white border border-white/20 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                <span>{heroBackgrounds[bgIndex].label}</span>
              </div>
            </div>

            <div className="relative z-10 mx-auto max-w-4xl text-center">
              {/* Iridescent Emerald & Violet Pill */}
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-slate-950/80 px-4 py-1.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl transition hover:scale-105 hover:border-emerald-400">
                  <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="bg-gradient-to-r from-emerald-400 to-electric-400 bg-clip-text text-transparent font-bold">
                    Next-Gen 2026 Edition
                  </span>
                  <span className="text-white/40">|</span>
                  <span className="text-slate-100">Smart GST Billing, Barcode & Automated UPI</span>
                  <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                </div>
              </Reveal>

              {/* Main Headline */}
              <Reveal delay={100}>
                <h1 className="mt-6 font-heading text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl drop-shadow-md">
                  Smart Billing.{" "}
                  <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-electric-400 bg-clip-text text-transparent">
                    Simple Business.
                  </span>
                </h1>
              </Reveal>

              {/* Subtitle */}
              <Reveal delay={150}>
                <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-100 sm:text-xl leading-relaxed font-normal drop-shadow">
                  {SUBTITLE}
                </p>
              </Reveal>

              {/* Action Buttons */}
              <Reveal delay={200}>
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <Link
                    to="/register"
                    className="btn-primary w-full sm:w-auto !px-8 !py-4 text-base font-bold shadow-xl shadow-brand-500/50 hover:shadow-brand-500/70 hover:scale-105 transition-all"
                  >
                    <Sparkles className="h-4 w-4 text-white" />
                    <span>Get Started Free</span>
                    <ArrowRight className="h-5 w-5" />
                  </Link>

                  <a
                    href="#register"
                    className="btn inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-slate-900/60 px-7 py-4 text-base font-semibold text-white backdrop-blur-md shadow-xl transition-all duration-300 hover:bg-slate-900/90 hover:border-white hover:scale-105"
                  >
                    <Store className="h-4 w-4 text-emerald-400" />
                    <span>Register My Shop</span>
                  </a>
                </div>
              </Reveal>

              {/* Trust Proof Badges */}
              <Reveal delay={250}>
                <div className="mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs text-slate-200">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {[
                        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&auto=format&fit=crop&q=80",
                        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&auto=format&fit=crop&q=80",
                        "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=64&auto=format&fit=crop&q=80",
                        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=64&auto=format&fit=crop&q=80",
                      ].map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt="User"
                          className="h-7 w-7 rounded-full border-2 border-slate-900 object-cover shadow-sm"
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="font-bold text-white">4.9/5</span>
                      <span className="text-slate-300">(25,000+ businesses)</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span className="font-medium text-slate-100">Govt. GST & E-Invoice Compliant</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-emerald-400" />
                    <span className="font-medium text-slate-100">256-Bit Bank Encryption</span>
                  </div>
                </div>

                {/* 3-Second Background Slideshow Navigation Pills */}
                <div className="mt-8 flex items-center justify-center gap-2">
                  {heroBackgrounds.map((bg, i) => (
                    <button
                      key={i}
                      onClick={() => setBgIndex(i)}
                      aria-label={`Switch background to ${bg.title}`}
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        bgIndex === i
                          ? "w-8 bg-emerald-400 shadow-md shadow-emerald-400/50"
                          : "w-2 bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  ))}
                </div>
              </Reveal>
            </div>
          </div>

          {/* =========================================================================
              HERO VISUAL SHOWCASE: REAL IMAGES WITH SMOOTH SCALE ANIMATION
              Features high-resolution trade photos with zoom-in effects & live bill HUD
          ========================================================================= */}
          <div className="mt-12 sm:mt-16">
            <Reveal delay={200}>
              <div className="relative mx-auto max-w-5xl">
                {/* Ambient glow behind hero frame */}
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-brand-500/30 via-emerald-400/20 to-electric-600/30 blur-3xl -z-10" />

                {/* Overlapping Floating Mini Card #1 (Top-Left): Live Barcode POS with real Barcode Stripes & Laser Scan */}
                <div className="absolute -top-8 -left-4 sm:-left-10 z-30 hidden lg:flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-2xl dark:bg-slate-900/95 dark:border-white/15 group cursor-pointer hover:scale-105 transition-all duration-300">
                  {/* Real Animated Barcode Graphics with Laser Beam */}
                  <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-300/80 bg-white p-2 shadow-inner shrink-0 w-24">
                    {/* Animated Red Laser Scanning Beam */}
                    <div className="absolute inset-x-0 h-[2px] bg-red-500 shadow-[0_0_8px_#ef4444] animate-pulse top-1/2 -translate-y-1/2" />
                    
                    {/* Authentic Barcode Lines (Alternating Bar Widths) */}
                    <div className="flex h-8 w-full items-stretch justify-center gap-[2px]">
                      <span className="w-[3px] bg-black" />
                      <span className="w-[1px] bg-black" />
                      <span className="w-[2px] bg-black" />
                      <span className="w-[4px] bg-black" />
                      <span className="w-[1px] bg-black" />
                      <span className="w-[3px] bg-black" />
                      <span className="w-[1px] bg-black" />
                      <span className="w-[2px] bg-black" />
                      <span className="w-[4px] bg-black" />
                      <span className="w-[2px] bg-black" />
                      <span className="w-[1px] bg-black" />
                      <span className="w-[3px] bg-black" />
                      <span className="w-[2px] bg-black" />
                      <span className="w-[3px] bg-black" />
                    </div>
                    {/* Barcode Number Code */}
                    <span className="mt-1 font-mono text-[9px] font-black tracking-widest text-slate-900">
                      890103084
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Live Barcode POS</p>
                    </div>
                    <p className="text-[11px] text-slate-500">15s Instant Invoice</p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <ScanLine className="h-3 w-3" />
                      <span>Barcode Scanner Active</span>
                    </div>
                  </div>
                </div>

                {/* Overlapping Floating Mini Card #2 (Bottom-Right): UPI QR Payment */}
                <div className="absolute -bottom-8 -right-4 sm:-right-10 z-30 hidden lg:flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-2xl dark:bg-slate-900/95 dark:border-white/15 group cursor-pointer hover:scale-105 transition-all duration-300">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 p-1.5 shadow-inner shrink-0 dark:bg-slate-800 border border-slate-200 dark:border-white/10">
                    <QrCode className="h-10 w-10 text-slate-900 dark:text-white" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex h-4 w-4 items-center justify-center rounded bg-emerald-500 text-[8px] font-bold text-white shadow">
                        ₹
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Instant UPI Settlement</p>
                    </div>
                    <p className="text-[11px] text-slate-500">₹24,500 via PhonePe / GPay</p>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      0% Payment Gateway Fee
                    </span>
                  </div>
                </div>

                {/* Main Hero Showcase Container */}
                <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xl dark:border-white/15 dark:bg-slate-950">
                  {/* Trade Switcher Navigation Bar */}
                  <div className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-white/10 dark:bg-slate-900/90 gap-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {heroTrades.map((t, idx) => (
                        <button
                          key={t.id}
                          onClick={() => {
                            setActiveHeroTrade(idx);
                            setAutoRotate(false);
                          }}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                            activeHeroTrade === idx
                              ? "bg-gradient-to-r from-brand-600 to-electric-600 text-white shadow-md shadow-brand-500/20 scale-105"
                              : "text-slate-600 hover:text-slate-950 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                          }`}
                        >
                          {t.tab}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="hidden sm:inline">Live Mode • NIC GST Connected</span>
                    </div>
                  </div>

                  {/* Dual Grid: Scale-on-Hover High-Res Photo (Left) + Interactive Live Bill HUD (Right) */}
                  <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 items-center">
                    {/* Left: Interactive Photo with Scale Animation */}
                    <div className="lg:col-span-6">
                      <div className="image-zoom-container group relative h-72 sm:h-96 w-full rounded-2xl border border-slate-200/80 shadow-md dark:border-white/10 cursor-pointer">
                        {/* High-res Photo that smoothly scales on hover */}
                        <img
                          src={currentTrade.image}
                          alt={currentTrade.title}
                          className="image-zoom-img h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-115"
                        />

                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />

                        {/* Top Chip on Photo */}
                        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                          <span className="rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md border border-white/20">
                            {currentTrade.badge}
                          </span>
                          <span className="rounded-full bg-emerald-500/90 px-3 py-1 text-[11px] font-black text-slate-950 shadow-md">
                            {currentTrade.metric}
                          </span>
                        </div>

                        {/* Bottom Tag on Photo */}
                        <div className="absolute bottom-4 left-4 right-4 text-white">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                            <Store className="h-3.5 w-3.5" />
                            <span>{currentTrade.tagline}</span>
                          </div>
                          <h3 className="mt-1 font-heading text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                            {currentTrade.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-200 line-clamp-2 leading-relaxed">
                            {currentTrade.desc}
                          </p>
                          <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                            <Eye className="h-3.5 w-3.5" />
                            <span>Hover photo to zoom in 1.15x</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Live Interactive GST Billing HUD */}
                    <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-slate-900/60">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-white/10">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-heading text-base font-bold text-slate-900 dark:text-white">
                              Tax Invoice #BS-2026-104
                            </span>
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              GST VERIFIED
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">Date: Today • Customer: Walk-In Retail</p>
                        </div>

                        <span className="text-xs font-bold text-brand-600 dark:text-brand-400">
                          {currentTrade.product.gst}
                        </span>
                      </div>

                      {/* Item list in invoice */}
                      <div className="mt-4 space-y-2.5">
                        {cartItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 text-xs shadow-sm dark:border-white/5 dark:bg-slate-950"
                          >
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                              <p className="text-[10px] text-slate-400">
                                ₹{item.price} each • {item.gst}% Tax
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 dark:border-white/10 dark:bg-slate-900">
                                <button
                                  onClick={() => updateQty(item.id, -1)}
                                  className="text-slate-400 hover:text-rose-500 font-bold"
                                >
                                  -
                                </button>
                                <span className="font-bold text-slate-900 dark:text-white">{item.qty}</span>
                                <button
                                  onClick={() => updateQty(item.id, 1)}
                                  className="text-slate-400 hover:text-emerald-500 font-bold"
                                >
                                  +
                                </button>
                              </div>
                              <span className="font-bold text-slate-900 dark:text-white min-w-16 text-right">
                                ₹{(item.price * item.qty).toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Quick Add current trade item */}
                      <div className="mt-3 flex justify-end">
                        <button
                          onClick={() => addItem(currentTrade.product.name, currentTrade.product.price, 5)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add {currentTrade.tab.split(" ")[0]} item to bill</span>
                        </button>
                      </div>

                      {/* Live Calculation Bar */}
                      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-white/10 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Taxable Amount</span>
                          <span>₹{subtotal.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>CGST + SGST</span>
                          <span>₹{tax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900 dark:border-white/10 dark:text-white">
                          <span>Total Amount</span>
                          <span className="text-brand-600 dark:text-brand-400 text-lg">
                            ₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>

                      {/* WhatsApp Share Simulation */}
                      <div className="mt-5 flex gap-2">
                        <button
                          onClick={() => {
                            setWhatsappSent(true);
                            setTimeout(() => setWhatsappSent(false), 3000);
                          }}
                          className={`btn flex-1 !py-2.5 text-xs font-bold transition-all ${
                            whatsappSent
                              ? "bg-emerald-600 text-white"
                              : "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25"
                          }`}
                        >
                          <MessageSquareShare className="h-4 w-4" />
                          <span>{whatsappSent ? "✓ Bill Sent to WhatsApp" : "Share WhatsApp Bill"}</span>
                        </button>

                        <button
                          onClick={() => setPrintPreview(!printPreview)}
                          className="btn-outline !py-2.5 !px-3 text-xs font-bold"
                        >
                          <Printer className="h-4 w-4" />
                          <span>Thermal</span>
                        </button>
                      </div>

                      {printPreview && (
                        <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-3 font-mono text-[10px] text-slate-700 dark:border-white/20 dark:bg-slate-950 dark:text-slate-300 animate-pop">
                          <p className="font-bold text-center">--- BILLSAATHI THERMAL RECEIPT ---</p>
                          {cartItems.map((c) => (
                            <div key={c.id} className="flex justify-between py-0.5">
                              <span>{c.name.slice(0, 20)} x{c.qty}</span>
                              <span>₹{c.price * c.qty}</span>
                            </div>
                          ))}
                          <p className="border-t border-dashed border-slate-300 mt-1 pt-1 font-bold flex justify-between">
                            <span>TOTAL PAID:</span>
                            <span>₹{grandTotal.toFixed(2)}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ENTERPRISE TRUST STRIP
      ========================================================================= */}
      <section className="border-y border-slate-200/80 bg-white/60 py-8 dark:border-white/10 dark:bg-slate-950/60 backdrop-blur-xl">
        <div className="container-x">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Trusted by 25,000+ business owners across 140+ cities in India
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-10 opacity-85">
            {trustLogos.map((logo, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2 font-heading text-xs font-bold text-slate-700 shadow-sm transition hover:scale-105 hover:border-brand-500/50 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300"
              >
                <Building2 className="h-4 w-4 text-brand-500" />
                <span>{logo}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          FINTECH KPI METRICS SECTION (EMERALD & VIOLET)
      ========================================================================= */}
      <section className="section bg-gradient-to-b from-slate-50 to-white dark:from-[#030712] dark:to-slate-950">
        <div className="container-x">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 100}>
                <div className="glass-card glass-card-hover h-full flex flex-col justify-between group">
                  <div>
                    <span className="font-heading text-4xl sm:text-5xl font-black bg-gradient-to-r from-brand-600 via-emerald-500 to-electric-500 bg-clip-text text-transparent group-hover:scale-105 transition-transform inline-block">
                      {s.value}
                    </span>
                    <h3 className="mt-3 font-heading text-base font-bold text-slate-950 dark:text-white">
                      {s.label}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {s.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          BUILT FOR REAL COMMERCE: PHOTO SHOWCASE WITH SMOOTH ZOOM & SCALING
          High-resolution photography with hover zoom effects requested by user
      ========================================================================= */}
      <section className="section relative">
        <div className="container-x">
          <div className="mx-auto max-w-3xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300 border border-brand-500/20">
                <ScanLine className="h-3.5 w-3.5" /> High-Resolution Visual Experience
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                Engineered for Every Trade & Counter
              </h2>
              <p className="mt-4 text-base text-slate-600 sm:text-lg dark:text-slate-300">
                Hover to explore how real businesses across India accelerate checkout, automate GST, and prevent losses with BillSaathi.
              </p>
            </Reveal>
          </div>

          {/* 6-Card Photo Grid with Smooth Zoom-in & Scaling */}
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {industries.map((ind, i) => (
              <Reveal key={ind.name} delay={i * 100}>
                <div className="image-zoom-container group h-80 border border-slate-200/90 shadow-lg dark:border-white/10 dark:shadow-cardDark">
                  {/* Photo with smooth zoom-in scale */}
                  <img
                    src={ind.image}
                    alt={ind.name}
                    className="image-zoom-img h-full w-full object-cover"
                  />

                  {/* Dark gradient vignette overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-transparent" />

                  {/* Card Content Overlay */}
                  <div className="absolute inset-0 flex flex-col justify-between p-6 text-white">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-md border border-white/25">
                        {ind.tag}
                      </span>
                      <span className="text-2xl">{ind.icon}</span>
                    </div>

                    <div>
                      <span className="inline-block rounded-md bg-brand-500 px-2 py-0.5 text-[10px] font-black text-slate-950">
                        {ind.metric}
                      </span>
                      <h3 className="mt-2 font-heading text-xl font-bold text-white group-hover:text-brand-300 transition-colors">
                        {ind.name}
                      </h3>
                      <ul className="mt-3 space-y-1 text-xs text-slate-200/90">
                        {ind.points.slice(0, 2).map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-center gap-1.5">
                            <Check className="h-3 w-3 text-brand-400" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          INTERACTIVE 3D BENTO GRID (FEATURES SECTION)
      ========================================================================= */}
      <section className="section bg-slate-50/70 dark:bg-[#040814] border-y border-slate-200/80 dark:border-white/10">
        <div className="container-x">
          <div className="mx-auto max-w-3xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                <Sparkles className="h-3.5 w-3.5" /> Complete Fintech Operating System
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                Everything You Need to Run & Grow in 2026
              </h2>
              <p className="mt-4 text-base text-slate-600 sm:text-lg dark:text-slate-300">
                Packed with cutting-edge tools to eliminate manual accounting headaches forever.
              </p>
            </Reveal>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.id} delay={i * 90}>
                <div className="glass-card glass-card-hover group relative flex h-full flex-col justify-between overflow-hidden">
                  {/* Subtle top edge emerald gradient line */}
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-brand-500 via-emerald-400 to-electric-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 border border-brand-100 dark:border-white/10 dark:bg-brand-500/10 transition-transform duration-300 group-hover:scale-110">
                        {renderFeatureIcon(f.icon)}
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                        {f.tag}
                      </span>
                    </div>

                    <h3 className="mt-6 font-heading text-xl font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {f.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5 text-xs">
                    <span className="font-semibold text-brand-600 dark:text-brand-400">
                      ⚡ {f.highlight}
                    </span>
                    <Link
                      to="/features"
                      className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
                    >
                      Explore <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link to="/features" className="btn-outline !px-7 !py-3.5 text-sm font-bold">
              <span>View All 30+ Features & GST Tools</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================================
          HOW IT WORKS (3 SIMPLE STEPS)
      ========================================================================= */}
      <section className="section">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-electric-50 px-3 py-1 text-xs font-bold text-electric-700 dark:bg-electric-500/10 dark:text-electric-300">
                <Clock className="h-3.5 w-3.5" /> Instant Onboarding
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                Up and Running in 3 Easy Steps
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Switching from pen-paper or legacy software takes under 5 minutes.
              </p>
            </Reveal>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 120}>
                <div className="glass-card glass-card-hover relative flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-4xl font-black bg-gradient-to-r from-brand-600 via-emerald-500 to-electric-500 bg-clip-text text-transparent">
                      {s.step}
                    </span>
                    <div className="h-9 w-9 rounded-full bg-brand-500/10 flex items-center justify-center text-brand-600 dark:text-brand-400">
                      <Check className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {s.desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5 text-xs font-semibold text-brand-600 dark:text-brand-400">
                    Step {i + 1} of 3
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          INSTANT SHOP REGISTRATION SECTION (MERCHANT ID & POS PASSWORD GENERATION)
      ========================================================================= */}
      <section id="register" className="section relative bg-gradient-to-b from-transparent via-emerald-950/10 to-transparent border-t border-slate-200/80 dark:border-white/10">
        <div className="container-x max-w-4xl">
          <Reveal>
            <ShopRegisterForm
              title="Register Your Shop & Get POS Credentials"
              subtitle="Apni dukaan register karein aur turant User Panel (Counter POS) & Admin Dashboard ke login ID aur password prapt karein."
            />
          </Reveal>
        </div>
      </section>

      {/* =========================================================================
          PRICING PLANS SECTION (MONTHLY / YEARLY TOGGLE)
      ========================================================================= */}
      <section className="section bg-slate-50/70 dark:bg-slate-950/70 border-t border-slate-200/80 dark:border-white/10">
        <div className="container-x">
          <div className="mx-auto max-w-3xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <Check className="h-3.5 w-3.5" /> Transparent Pricing
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                Pick the Right Plan for Your Business
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                Start completely free. Upgrade anytime as your volume grows.
              </p>

              {/* Monthly / Yearly Billing Toggle */}
              <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-md dark:border-white/10 dark:bg-slate-900">
                <button
                  onClick={() => setIsYearly(false)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    !isYearly
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  onClick={() => setIsYearly(true)}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    isYearly
                      ? "bg-gradient-to-r from-brand-600 via-emerald-500 to-electric-600 text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  <span>Annual Plan</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold text-white">
                    Save 20%
                  </span>
                </button>
              </div>
            </Reveal>
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-3 items-stretch">
            {plans.map((p, i) => {
              const price = isYearly ? p.yearly : p.monthly;
              const period = isYearly ? "/yr" : "/mo";

              return (
                <Reveal key={p.id} delay={i * 120}>
                  <div
                    className={`relative flex h-full flex-col justify-between rounded-3xl p-7 transition-all duration-300 ${
                      p.popular
                        ? "border-2 border-brand-500 bg-white shadow-2xl shadow-brand-500/25 dark:border-brand-400 dark:bg-slate-900 lg:scale-105 z-10"
                        : "border border-slate-200/90 bg-white/80 shadow-md backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/60"
                    }`}
                  >
                    {p.popular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-600 via-emerald-500 to-electric-600 px-4 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-md">
                        {p.tag}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
                          {p.name}
                        </h3>
                        {!p.popular && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-400">
                            {p.tag}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {p.desc}
                      </p>

                      <div className="mt-6 flex items-baseline gap-1">
                        <span className="font-heading text-4xl sm:text-5xl font-black text-slate-950 dark:text-white">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                          {p.monthly === 0 ? "forever" : period}
                        </span>
                      </div>

                      <div className="mt-6 space-y-3 border-t border-slate-100 pt-6 dark:border-white/10">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Included features:
                        </p>
                        <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                          {p.features.map((feat, fi) => (
                            <li key={fi} className="flex items-center gap-2.5">
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-white/5">
                      <Link
                        to="/contact"
                        className={`w-full justify-center ${
                          p.popular ? "btn-primary !py-3.5" : "btn-outline !py-3.5"
                        }`}
                      >
                        <span>{p.cta}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================================
          CUSTOMER STORIES SECTION WITH PORTRAITS
      ========================================================================= */}
      <section className="section">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                <Star className="h-3.5 w-3.5 fill-current" /> Customer Success Stories
              </span>
              <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                Loved by 25,000+ Business Owners Across India
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Real shopkeepers, distributors & enterprises sharing their daily transformation.
              </p>
            </Reveal>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 120}>
                <div className="glass-card glass-card-hover flex h-full flex-col justify-between group">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex text-amber-400">
                        {[...Array(t.rating)].map((_, s) => (
                          <Star key={s} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        {t.metric}
                      </span>
                    </div>

                    <blockquote className="mt-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
                      &ldquo;{t.text}&rdquo;
                    </blockquote>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4 dark:border-white/5">
                    <img
                      src={t.image}
                      alt={t.name}
                      className="h-12 w-12 rounded-full object-cover border-2 border-brand-500/40 group-hover:scale-105 transition-transform"
                    />
                    <div>
                      <p className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                        {t.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.role} • <span className="font-medium text-brand-600 dark:text-brand-400">{t.location}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          FAQ SECTION (INTERACTIVE ACCORDION)
      ========================================================================= */}
      <section className="section bg-slate-50/70 dark:bg-slate-950/70 border-t border-slate-200/80 dark:border-white/10">
        <div className="container-x max-w-3xl">
          <div className="text-center">
            <Reveal>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                Frequently Asked Questions
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Got questions? We have answers. If you need anything else, our team is available 24/7.
              </p>
            </Reveal>
          </div>

          <div className="mt-12 space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <Reveal key={i} delay={i * 60}>
                  <div className="rounded-2xl border border-slate-200/80 bg-white transition dark:border-white/10 dark:bg-slate-900 overflow-hidden shadow-sm">
                    <button
                      onClick={() => setOpenFaq(isOpen ? -1 : i)}
                      className="flex w-full items-center justify-between p-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <span className="font-heading text-base font-bold text-slate-900 dark:text-white">
                        {faq.q}
                      </span>
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300 shrink-0 ml-4">
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 px-5 pb-5 pt-3 text-sm text-slate-600 dark:border-white/5 dark:text-slate-300 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 rounded-2xl border border-brand-500/20 bg-brand-50/50 p-6 text-center dark:border-white/10 dark:bg-brand-500/5">
            <p className="text-sm font-bold text-slate-900 dark:text-white">Still have questions?</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Talk to our dedicated GST product specialists today.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link to="/contact" className="btn-primary !py-2 !px-4 text-xs">
                Speak to an Expert
              </Link>
              <a href="tel:+919876543210" className="btn-outline !py-2 !px-4 text-xs">
                Call +91 98765 43210
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FINAL CALL TO ACTION BANNER
      ========================================================================= */}
      <CtaBanner />
    </div>
  );
}
