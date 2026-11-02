import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import { industries } from "../data/siteData.js";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function Industries() {
  return (
    <>
      <PageHeader
        badge="Tailored Solutions"
        title="Solutions for Every Trade"
        subtitle="Kirana, Garments, Medical Store ya Wholesale — har business ke trade nuances ke liye tailor-made modules."
      />

      <section className="section">
        <div className="container-x grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {industries.map((ind, i) => (
            <Reveal key={ind.name} delay={(i % 3) * 120}>
              <div className="glass-card glass-card-hover group flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{ind.icon}</span>
                    <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-electric-400 transition-colors">
                      {ind.name}
                    </h3>
                  </div>

                  <ul className="mt-6 space-y-2.5">
                    {ind.points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/5">
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-electric-400 hover:gap-2 transition-all"
                  >
                    <span>Get free demo for {ind.name.split(" ")[0]}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
