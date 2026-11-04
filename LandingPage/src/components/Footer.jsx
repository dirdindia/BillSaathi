import { useState } from "react";
import { Link } from "react-router-dom";
import { BRAND, TAGLINE, menu } from "../data/siteData.js";
import Logo from "./Logo.jsx";
import { ShieldCheck, Lock, Sparkles, CheckCircle2, ArrowRight, Phone, Mail, MapPin } from "lucide-react";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <footer className="relative border-t border-slate-200/80 bg-white/60 dark:border-white/10 dark:bg-[#060911] backdrop-blur-md overflow-hidden">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-96 w-[700px] rounded-full bg-brand-600/5 dark:bg-electric-600/10 blur-[120px]" />

      <div className="container-x py-16 lg:py-20 relative">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Info */}
          <div className="lg:col-span-4">
            <Link to="/" className="group inline-flex items-center">
              <Logo size="lg" subtitle="Fintech OS for Modern Business" />
            </Link>
            
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              India&apos;s most intuitive GST billing, smart inventory management & instant WhatsApp payment platform. Built for modern businesses.
            </p>

            {/* Trust Badges */}
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                GST Compliant
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <Lock className="h-3.5 w-3.5 text-brand-500" />
                256-Bit SSL
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-electric-400" />
                99.9% Uptime
              </span>
            </div>

            <div className="mt-6 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-brand-600 dark:text-electric-400" />
                <span>+91 98765 43210 (Toll Free Support)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-brand-600 dark:text-electric-400" />
                <span>support@billsaathi.in</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-electric-400" />
                <span>Tech Park, Raipur & Bangalore, India</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Platform
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li><Link to="/register" className="font-bold text-brand-600 dark:text-brand-400 hover:underline">Register Shop (Free)</Link></li>
                <li><Link to="/features" className="hover:text-brand-600 dark:hover:text-electric-400 transition">GST Invoicing</Link></li>
                <li><Link to="/features" className="hover:text-brand-600 dark:hover:text-electric-400 transition">E-Way Bills</Link></li>
                <li><Link to="/features" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Inventory & Barcode</Link></li>
                <li><Link to="/features" className="hover:text-brand-600 dark:hover:text-electric-400 transition">WhatsApp Billing</Link></li>
                <li><Link to="/features" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Party Khata Ledger</Link></li>
              </ul>
            </div>

            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Industries
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li><Link to="/industries" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Retail & Kirana</Link></li>
                <li><Link to="/industries" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Apparel & Textiles</Link></li>
                <li><Link to="/industries" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Pharma & Medical</Link></li>
                <li><Link to="/industries" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Mobile & Electronics</Link></li>
                <li><Link to="/industries" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Wholesale & FMCG</Link></li>
              </ul>
            </div>

            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Company
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li><Link to="/about" className="hover:text-brand-600 dark:hover:text-electric-400 transition">About Us</Link></li>
                <li><Link to="/marketing" className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5"><span>Marketing Pamphlet</span><span className="text-[9px] bg-emerald-500/10 text-emerald-600 px-1 py-0.2 rounded font-bold">PDF</span></Link></li>
                <li><Link to="/pricing" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Pricing Plans</Link></li>
                <li><Link to="/contact" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Book a Demo</Link></li>
                <li><Link to="/contact" className="hover:text-brand-600 dark:hover:text-electric-400 transition">Contact & Help</Link></li>
                <li><span className="inline-flex items-center gap-1 text-emerald-500 font-medium text-xs">● System Normal</span></li>
              </ul>
            </div>
          </div>

          {/* Newsletter Box */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-6 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="font-heading text-sm font-bold text-slate-900 dark:text-white">
                Fintech & GST Newsletter
              </p>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Stay updated on GST tax law changes, billing tips & product upgrades. No spam, ever.
              </p>
              
              {subscribed ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>You&apos;re subscribed! Welcome aboard.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="mt-4 space-y-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter business email"
                    className="input !py-2.5 !text-xs"
                  />
                  <button
                    type="submit"
                    className="btn-primary w-full !py-2 text-xs justify-center"
                  >
                    Subscribe Now <ArrowRight className="h-3 w-3" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-8 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row">
          <p>© 2026 DIRD India Private Limited. All rights reserved. Made with ❤️ for Indian MSMEs.</p>
          <div className="flex gap-6">
            <Link to="/about" className="hover:underline">Privacy Policy</Link>
            <Link to="/about" className="hover:underline">Terms of Service</Link>
            <Link to="/about" className="hover:underline">Security Architecture</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
