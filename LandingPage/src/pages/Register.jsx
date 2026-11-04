import PageHeader from "../components/PageHeader.jsx";
import Reveal from "../components/Reveal.jsx";
import ShopRegisterForm from "../components/ShopRegisterForm.jsx";
import {
  ShieldCheck,
  Zap,
  CheckCircle2,
  Store,
  QrCode,
  Printer,
  Sparkles,
  Users2,
  Lock,
} from "lucide-react";

const benefits = [
  {
    icon: Zap,
    title: "15s Instant Invoice & Barcode POS",
    desc: "Speed up counter queues with real-time barcode scanning and keyboard shortcuts.",
  },
  {
    icon: QrCode,
    title: "Dynamic UPI QR & WhatsApp Bills",
    desc: "Customers scan UPI to pay instantly. Invoices delivered directly to WhatsApp.",
  },
  {
    icon: ShieldCheck,
    title: "100% Govt. GST & E-Invoice Ready",
    desc: "Auto HSN tax calculations with 1-click GSTR-1, GSTR-3B and E-Way bill export.",
  },
  {
    icon: Printer,
    title: "Thermal Printer & Split Payments",
    desc: "Supports 2-inch & 3-inch thermal printers via Bluetooth, USB and WiFi.",
  },
];

export default function Register() {
  return (
    <>
      <PageHeader
        badge="Zero Setup Fee • 100% Free to Start"
        title="Register Your Shop with BillSaathi"
        subtitle="Create your Merchant ID and secret password in 30 seconds. Start billing on User Panel POS counter immediately."
      />

      <section className="section relative">
        <div className="container-x">
          <div className="grid gap-12 lg:grid-cols-12 items-start">
            {/* Left Column: Registration Form */}
            <Reveal className="lg:col-span-7">
              <ShopRegisterForm
                title="Create Shop ID & Password"
                subtitle="Fill details below to get your User Panel (POS Terminal) & Admin Login credentials."
              />
            </Reveal>

            {/* Right Column: Why Register & Instant Access Highlights */}
            <div className="lg:col-span-5 space-y-6">
              <Reveal delay={150}>
                <div className="rounded-3xl border border-slate-200/90 bg-white/80 p-7 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" /> What You Get Instantly
                  </span>

                  <h3 className="mt-3 font-heading text-xl font-bold text-slate-900 dark:text-white">
                    Complete Control in Your UserPanel
                  </h3>

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Aapko UserPanel ke andar store management aur high-speed counter billing ka complete access milta hai:
                  </p>

                  <div className="mt-5 space-y-3.5">
                    {/* Store Owner Management */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900 dark:text-white">
                        <Store className="h-4 w-4 text-emerald-500" />
                        <span>1. Store Owner Dashboard (UserPanel)</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Real-time daily sales, GSTR-1/3B tax reports, stock inventory aur party khata ledger ka complete control.
                      </p>
                    </div>

                    {/* Counter POS Terminal */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900 dark:text-white">
                        <Zap className="h-4 w-4 text-electric-500" />
                        <span>2. High-Speed Counter POS Terminal</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        15-second instant barcode billing, dynamic UPI QR payment, aur thermal receipt printing support.
                      </p>
                    </div>

                    {/* Staff Roles */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2 font-heading text-sm font-bold text-slate-900 dark:text-white">
                        <Users2 className="h-4 w-4 text-brand-500" />
                        <span>3. Staff / Cashier Counter Access</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Dukaan ke cashier ko alag Counter PIN dein taki wo sirf bill bana sake bina confidential profit data dekhe.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-emerald-500" /> 256-Bit Bank Encryption
                    </span>
                    <span>100% Free Forever</span>
                  </div>
                </div>
              </Reveal>

              {/* Feature Highlights */}
              <Reveal delay={250}>
                <div className="rounded-3xl border border-slate-200/90 bg-white/80 p-7 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80">
                  <h4 className="font-heading text-base font-bold text-slate-900 dark:text-white mb-4">
                    Why 25,000+ Indian Businesses Trust BillSaathi
                  </h4>

                  <div className="space-y-4">
                    {benefits.map((b, i) => {
                      const Icon = b.icon;
                      return (
                        <div key={i} className="flex items-start gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {b.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {b.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

