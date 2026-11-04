import React from "react";
import dirdLogoImg from "./dird logo.webp";

export default function DirdLogo({
  size = "md",
  showSubtitle = true,
  className = "",
  theme = "light", // "dark" (white text for dark bg) or "light" (dark text for white bg)
}) {
  const iconSizes = {
    sm: "w-8 h-8",
    md: "w-11 h-11",
    lg: "w-14 h-14",
  };

  const iconSizeClass = iconSizes[size] || "w-11 h-11";
  const isLight = theme === "light";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Official DIRD Logo Image */}
      <div
        className={`relative shrink-0 rounded-xl overflow-hidden bg-white p-0.5 border border-slate-200 shadow-sm flex items-center justify-center ${iconSizeClass}`}
      >
        <img
          src={dirdLogoImg}
          alt="DIRD INDIA PVT LTD"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-black tracking-wider uppercase font-heading ${
              size === "lg" ? "text-xl" : size === "sm" ? "text-sm" : "text-base"
            } ${isLight ? "text-slate-900" : "text-white"}`}
          >
            DIRD INDIA
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
            PVT LTD
          </span>
        </div>

        {showSubtitle && (
          <span
            className={`text-[9.5px] font-medium tracking-wide ${
              isLight ? "text-slate-600" : "text-slate-300"
            }`}
          >
            DIRD INDIA PRIVATE LIMITED
          </span>
        )}
      </div>
    </div>
  );
}
