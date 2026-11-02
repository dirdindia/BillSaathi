import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import { features } from "../data/siteData.js";
import {
  Receipt,
  Boxes,
  MessageSquareShare,
  Users2,
  BarChart3,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function Features() {
  const renderIcon = (name) => {
    const props = { className: "h-6 w-6 text-brand-600 dark:text-electric-400" };
    switch (name) {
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
    <>
      <PageHeader
        badge="Fintech Operating System"
        title="Modern Business Features"
        subtitle="Billing se lekar automated GST, inventory, aur staff management tak — sab ek seamless dashboard mein."
      />

      <section className="section">
        <div className="container-x">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 120}>
                <div className="glass-card glass-card-hover group relative flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 border border-brand-100 dark:border-white/10 dark:bg-electric-500/10">
                        {renderIcon(f.icon)}
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                        {f.tag}
                      </span>
                    </div>

                    <h3 className="mt-5 font-heading text-xl font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-electric-400 transition-colors">
                      {f.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/5 text-xs font-semibold text-brand-600 dark:text-electric-400">
                    <span>⚡ {f.highlight}</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
