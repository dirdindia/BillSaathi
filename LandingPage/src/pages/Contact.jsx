import { useState } from "react";
import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import { Phone, MessageSquare, Mail, MapPin, Send, CheckCircle2, Sparkles, Clock } from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({ name: "", phone: "", business: "", message: "" });
  const [sent, setSent] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    console.log("Form data:", form);
    setSent(true);
    setForm({ name: "", phone: "", business: "", message: "" });
  }

  return (
    <>
      <PageHeader
        badge="24/7 Dedicated Support"
        title="Get in Touch with Us"
        subtitle="Free personalised demo chahiye ya koi sawal hai? Hamari team 30 minute mein aapko sampark karegi."
      />

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-12 items-start">
          {/* Form */}
          <Reveal className="lg:col-span-7">
            <div className="glass-card p-8">
              <h2 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
                Book a Free 1-on-1 Product Demo
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Hamare GST specialist aapke business setup ke anusar tailored walkthrough denge.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Your Full Name
                    </label>
                    <input
                      id="name"
                      name="name"
                      required
                      value={form.name}
                      onChange={handleChange}
                      className="input"
                      placeholder="e.g. Ramesh Agrawal"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mobile Number (WhatsApp)
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      value={form.phone}
                      onChange={handleChange}
                      className="input"
                      placeholder="10 digit number"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="business" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Business / Trade Name & City
                  </label>
                  <input
                    id="business"
                    name="business"
                    value={form.business}
                    onChange={handleChange}
                    className="input"
                    placeholder="e.g. Agrawal Super Store, Raipur"
                  />
                </div>

                <div>
                  <label htmlFor="message" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Requirements / Questions
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows="3"
                    value={form.message}
                    onChange={handleChange}
                    className="input"
                    placeholder="Aapko barcode billing, e-way bill ya multi-store setup chahiye?"
                  />
                </div>

                <button type="submit" className="btn-primary w-full !py-3.5 text-sm font-bold justify-center">
                  <Send className="h-4 w-4" />
                  <span>Request Free Demo & Callback</span>
                </button>

                {sent && (
                  <div className="animate-pop flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-500/20">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span>Dhanyavaad! Hamari team agle 30 minute ke bheetar aapse WhatsApp/Call par judegi.</span>
                  </div>
                )}
              </form>
            </div>
          </Reveal>

          {/* Contact Details */}
          <Reveal delay={150} className="lg:col-span-5 space-y-4">
            <div className="glass-card p-6 space-y-5">
              <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                Contact Channels
              </h3>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 border border-brand-100 dark:border-white/10 dark:bg-electric-500/10 shrink-0">
                  <Phone className="h-4 w-4 text-brand-600 dark:text-electric-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Toll-Free Phone</p>
                  <a href="tel:+919876543210" className="text-sm font-bold text-slate-900 dark:text-white hover:underline">
                    +91 98765 43210
                  </a>
                  <p className="text-[11px] text-slate-500">Mon - Sat, 9:00 AM - 8:00 PM</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 dark:border-white/10 dark:bg-emerald-950/30 shrink-0">
                  <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Instant WhatsApp Support</p>
                  <a href="https://wa.me/919876543210" target="_blank" rel="noreferrer" className="text-sm font-bold text-slate-900 dark:text-white hover:underline">
                    +91 98765 43210
                  </a>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Average reply in 2 minutes</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 border border-electric-100 dark:border-white/10 dark:bg-electric-500/10 shrink-0">
                  <Mail className="h-4 w-4 text-electric-600 dark:text-electric-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Official Email</p>
                  <a href="mailto:hello@billsaathi.in" className="text-sm font-bold text-slate-900 dark:text-white hover:underline">
                    hello@billsaathi.in
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 dark:border-white/10 dark:bg-slate-800 shrink-0">
                  <MapPin className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Headquarters</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Surajpur, Chhattisgarh 497229, India
                  </p>
                  <p className="text-[11px] text-slate-500">Regional Centers: Raipur & Bengaluru</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-brand-500/20 bg-brand-50/50 p-5 dark:border-white/10 dark:bg-electric-500/5">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-700 dark:text-electric-300">
                <Clock className="h-4 w-4" />
                <span>Quick Response Guarantee</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Over 98% of our customer queries are resolved on the first call or WhatsApp interaction.
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
