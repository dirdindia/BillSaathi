export default function Logo({
  size = "md",
  showText = true,
  showBadge = true,
  subtitle = "Fintech OS for Business",
  className = "",
  textClassName = "",
}) {
  // Size dimensions
  const dims = {
    xs: { icon: 28, text: "text-base", badge: "text-[9px] px-1 py-0.2" },
    sm: { icon: 34, text: "text-lg", badge: "text-[9px] px-1.5 py-0.5" },
    md: { icon: 40, text: "text-xl", badge: "text-[10px] px-1.5 py-0.5" },
    lg: { icon: 48, text: "text-2xl", badge: "text-[11px] px-2 py-0.5" },
    xl: { icon: 60, text: "text-3xl", badge: "text-xs px-2.5 py-1" },
  }[size] || { icon: 40, text: "text-xl", badge: "text-[10px] px-1.5 py-0.5" };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* 2026 Fintech Emblem SVG */}
      <div
        className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: dims.icon, height: dims.icon }}
      >
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-md"
        >
          <defs>
            {/* Emerald Core Gradient */}
            <linearGradient id="bs-emerald-primary" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#059669" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>

            {/* Cyber Mint Highlight */}
            <linearGradient id="bs-mint-accent" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#6EE7B7" />
            </linearGradient>

            {/* Hyper Violet Accent */}
            <linearGradient id="bs-violet-glow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>

            {/* Warm Gold Dot */}
            <linearGradient id="bs-gold-spark" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>

            {/* Outer Drop Shadow */}
            <filter id="bs-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#059669" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Squircle App Container */}
          <rect
            width="100"
            height="100"
            rx="26"
            fill="url(#bs-emerald-primary)"
            filter="url(#bs-shadow)"
          />

          {/* Subtle Inner Glass Highlight */}
          <rect
            x="2"
            y="2"
            width="96"
            height="96"
            rx="24"
            stroke="white"
            strokeOpacity="0.22"
            strokeWidth="2.5"
          />

          {/* Stylized Bill & B-S Monogram */}
          {/* Left Vertical Bill Spine */}
          <path
            d="M26 24C26 21.7909 27.7909 20 30 20H42C44.2091 20 46 21.7909 46 24V76C46 78.2091 44.2091 80 42 80H30C27.7909 80 26 78.2091 26 76V24Z"
            fill="white"
            fillOpacity="0.96"
          />

          {/* Top Loop of the "B" (Represents digital Invoice & Ledger) */}
          <path
            d="M38 20H58C66.8366 20 74 26.268 74 34C74 41.732 66.8366 48 58 48H38V20Z"
            fill="white"
            fillOpacity="0.96"
          />

          {/* Inner Negative Space Cutout for Top Loop */}
          <path
            d="M48 29H57C61.4183 29 65 31.2386 65 34C65 36.7614 61.4183 39 57 39H48V29Z"
            fill="url(#bs-emerald-primary)"
          />

          {/* Bottom Loop of the "B" & "S" Curve (Forms Indian Rupee ₹ & Forward Handshake Loop) */}
          <path
            d="M38 46H60C69.3888 46 77 52.7157 77 61C77 69.2843 69.3888 76 60 76H36C33.7909 76 32 74.2091 32 72V64C32 54.0589 40.0589 46 50 46"
            stroke="url(#bs-mint-accent)"
            strokeWidth="9"
            strokeLinecap="round"
          />

          {/* Inner Rupee Currency Crossbar (₹ Fintech Symbol) */}
          <path
            d="M24 37H52"
            stroke="#059669"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M24 45H48"
            stroke="#059669"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Golden Instant Settlement Spark Dot (✦) */}
          <circle cx="73" cy="23" r="5" fill="url(#bs-gold-spark)" />
          <circle cx="73" cy="23" r="7" stroke="white" strokeWidth="1.5" strokeOpacity="0.6" />
        </svg>
      </div>

      {/* Typography / Wordmark */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-heading font-extrabold tracking-tight text-slate-900 dark:text-white ${dims.text} ${textClassName}`}
            >
              Bill<span className="bg-gradient-to-r from-brand-600 to-emerald-500 bg-clip-text text-transparent dark:from-brand-400 dark:to-emerald-300">Saathi</span>
            </span>
            {showBadge && (
              <span
                className={`rounded-full bg-brand-50 font-black text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 border border-brand-500/20 ${dims.badge}`}
              >
                PRO
              </span>
            )}
          </div>
          {subtitle && (
            <span className="text-[10px] font-medium tracking-wide text-slate-400 dark:text-slate-500 -mt-1 hidden sm:block">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
