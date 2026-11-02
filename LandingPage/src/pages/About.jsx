import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import { BRAND } from "../data/siteData.js";
import { ShieldCheck, HeartHandshake, Zap, Target, Users, MapPin } from "lucide-react";

const values = [
  {
    icon: <Target className="h-6 w-6 text-brand-600 dark:text-electric-400" />,
    title: "15-Second Simplicity",
    desc: "Jo software dukaandaar 5 minute mein na seekh sake, wo humne nahi banaya. Har screen minimalist aur intuitive hai.",
  },
  {
    icon: <HeartHandshake className="h-6 w-6 text-brand-600 dark:text-electric-400" />,
    title: "Transparent & Honest",
    desc: "No hidden charges, no sudden lockouts. Free plan will always remain genuinely free for small businesses.",
  },
  {
    icon: <Zap className="h-6 w-6 text-brand-600 dark:text-electric-400" />,
    title: "Local & Real-Time Support",
    desc: "Call center ke bots nahi, seedha dedicated support specialists jo aapke local language mein problem solve karein.",
  },
];

export default function About() {
  return (
    <>
      <PageHeader
        badge="Our Mission"
        title={`About ${BRAND}`}
        subtitle="Empowering India's 63+ Million MSMEs with world-class fintech infrastructure and effortless compliance."
      />

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-2 items-center">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-electric-400">
              Why We Built BillSaathi
            </span>
            <h2 className="mt-3 font-heading text-3xl font-extrabold text-slate-950 sm:text-4xl dark:text-white">
              Replacing Registers & Complex ERPs with Seamless Cloud Speed
            </h2>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Zyada tar dukaandaar aaj bhi register aur calculator se hisaab rakhte hain. Jo software use karte hain, wo ya to bahut complex hote hain ya high annual licensing fees charge karte hain.
            </p>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {BRAND} ko is vision ke saath banaya gaya hai ki GST billing, E-Way bills, inventory tracking aur WhatsApp collection ek smartphone ya computer se 15 second mein complete ho sake.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="glass-card p-4">
                <span className="font-heading text-3xl font-extrabold text-brand-600 dark:text-electric-400">25,000+</span>
                <p className="mt-1 text-xs text-slate-500">Active Business Stores</p>
              </div>
              <div className="glass-card p-4">
                <span className="font-heading text-3xl font-extrabold text-brand-600 dark:text-electric-400">140+</span>
                <p className="mt-1 text-xs text-slate-500">Cities across India</p>
              </div>
            </div>
          </Reveal>

          <div className="grid gap-4">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 120}>
                <div className="glass-card glass-card-hover flex items-start gap-4 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 border border-brand-100 dark:border-white/10 dark:bg-electric-500/10 shrink-0">
                    {v.icon}
                  </div>
                  <div>
                    <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">{v.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{v.desc}</p>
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
