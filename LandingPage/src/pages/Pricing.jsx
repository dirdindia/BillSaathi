import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import { plans, faqs } from "../data/siteData.js";
import { CheckCircle2, ArrowRight, ChevronDown, ChevronUp, Sparkles } from "lucide-react";

export default function Pricing() {
  const [yearly, setYearly] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <>
      <PageHeader
        badge="Clear & Predictable Plans"
        title="Simple, Transparent Pricing"
        subtitle="Koi hidden charges nahi. Start free forever and scale as your business expands."
      />

      <section className="section">
        <div className="container-x">
          {/* Monthly / Yearly Billing Toggle */}
          <div className="mx-auto mb-14 flex w-fit items-center gap-3 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-slate-900">
            <button
              onClick={() => setYearly(false)}
              className={`rounded-xl px-5 py-2 text-xs font-bold transition ${
                !yearly
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setYearly(true)}
              className={`flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold transition ${
                yearly
                  ? "bg-gradient-to-r from-brand-600 to-electric-600 text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span>Annual Plan</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold text-white">
                Save 20%
              </span>
            </button>
          </div>

          <div className="grid items-stretch gap-8 lg:grid-cols-3">
            {plans.map((p, i) => {
              const price = yearly ? p.yearly : p.monthly;
              const period = yearly ? "/yr" : "/mo";

              return (
                <Reveal key={p.name} delay={i * 120}>
                  <div
                    className={`relative flex h-full flex-col justify-between rounded-3xl p-8 transition-all duration-300 ${
                      p.popular
                        ? "border-2 border-brand-600 bg-white shadow-2xl shadow-brand-600/20 dark:border-electric-500 dark:bg-slate-900 lg:scale-105 z-10"
                        : "glass-card"
                    }`}
                  >
                    {p.popular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-600 to-electric-600 px-4 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-md">
                        {p.tag}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
                          {p.name}
                        </h3>
                        {!p.popular && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-400">
                            {p.tag}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{p.desc}</p>

                      <div className="mt-6 flex items-baseline gap-1">
                        <span className="font-heading text-4xl sm:text-5xl font-black text-slate-950 dark:text-white">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                          {p.monthly === 0 ? "forever" : period}
                        </span>
                      </div>

                      <div className="mt-8 space-y-3 border-t border-slate-100 pt-6 dark:border-white/10">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Included features:
                        </p>
                        <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                          {p.features.map((feat) => (
                            <li key={feat} className="flex items-center gap-2.5">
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

      {/* FAQ Accordion */}
      <section className="section bg-slate-50/70 dark:bg-slate-950/60 border-t border-slate-200/80 dark:border-white/10">
        <div className="container-x max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl font-extrabold text-slate-950 dark:text-white">
              Pricing FAQs
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Everything you need to know about plans, trials and billing.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((f, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={f.q} className="rounded-2xl border border-slate-200/80 bg-white transition dark:border-white/10 dark:bg-slate-900 shadow-sm overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : i)}
                    className="flex w-full items-center justify-between p-5 text-left font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                  >
                    <span>{f.q}</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300 shrink-0 ml-4">
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 pb-5 pt-3 text-sm text-slate-600 dark:border-white/5 dark:text-slate-300 leading-relaxed">
                      {f.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
