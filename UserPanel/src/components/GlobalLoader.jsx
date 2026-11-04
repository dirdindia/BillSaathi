import React, { useState, useEffect } from "react";
import { subscribeToLoading } from "../api";
import { Loader2 } from "lucide-react";

export const GlobalLoader = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    // Subscribe to api.js loading state changes
    const unsubscribe = subscribeToLoading((loading, count) => {
      setIsLoading(loading);
      setActiveCount(count);
    });

    return () => unsubscribe();
  }, []);

  if (!isLoading) return null;

  return (
    <>
      {/* 1. Top High-Tech Slim Progress Glow Line */}
      <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none">
        <div className="h-1 w-full bg-slate-200/20 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300 shadow-md shadow-emerald-500/50 animate-indeterminate"></div>
        </div>
      </div>

      {/* 2. Floating Micro Glass Indicator */}
      <div className="fixed top-3 right-4 z-[9999] pointer-events-none animate-fadeIn">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-obsidian-900/90 text-white border border-emerald-500/40 shadow-xl backdrop-blur-md text-xs font-semibold">
          <Loader2 size={13} className="text-emerald-400 animate-spin" />
          <span className="text-[11px] text-emerald-100 tracking-wide">
            Syncing API{activeCount > 1 ? ` (${activeCount})` : "..."}
          </span>
        </div>
      </div>
    </>
  );
};

export default GlobalLoader;

