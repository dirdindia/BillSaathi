export default function PageHeader({ title, subtitle, badge }) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-brand-50/50 via-white to-transparent py-16 sm:py-24 dark:border-white/10 dark:from-electric-950/20 dark:via-[#070b14] dark:to-[#070b14]">
      {/* Background glow */}
      <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-72 w-96 rounded-full bg-brand-500/15 dark:bg-electric-500/15 blur-3xl" />

      <div className="container-x relative mx-auto text-center max-w-3xl">
        {badge && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100/80 px-3.5 py-1 text-xs font-bold text-brand-700 dark:bg-electric-500/10 dark:text-electric-300 mb-4">
            {badge}
          </span>
        )}
        <h1 className="font-heading text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg dark:text-slate-300">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
