import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import { ArrowRight, Sparkles, ShieldCheck, CheckCircle } from "lucide-react";

export default function CtaBanner() {
  return (
    <section className="section relative overflow-hidden">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-700 to-electric-800 px-6 py-16 text-center text-white shadow-2xl shadow-brand-900/30 sm:px-12 lg:py-20 border border-white/20">
            {/* Background glowing orbs */}
            <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-electric-500/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-brand-400/30 blur-3xl" />

            <div className="relative mx-auto max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md border border-white/20">
                <Sparkles className="h-3.5 w-3.5 text-electric-300" /> Transform Your Business Today
              </span>

              <h2 className="mt-6 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                Ready to Experience Next-Gen <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-white via-emerald-100 to-electric-200 bg-clip-text text-transparent">
                  Fintech Billing in 2026?
                </span>
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-base text-emerald-100/90 sm:text-lg">
                Join 25,000+ businesses saving an average of 15 hours every week with automated GST billing, live inventory and instant UPI payouts.
              </p>

              {/* Action buttons */}
              <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                <Link
                  to="/register"
                  className="btn inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-slate-900 shadow-xl transition-all duration-300 hover:bg-slate-100 hover:scale-[1.02]"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  className="btn inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:bg-white/20 hover:border-white/50"
                >
                  <span>Book a Live Demo</span>
                </Link>
              </div>

              {/* Highlights below buttons */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-emerald-100/80">
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-300" />
                  <span>Free Forever Plan Available</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-300" />
                  <span>No Credit Card Required</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  <span>100% Indian GST Compliant</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
