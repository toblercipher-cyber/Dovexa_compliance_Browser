"use client";

import React from "react";

interface DevoxaLogoProps {
  size?: number | string;
  className?: string;
  showText?: boolean;
  textClassName?: string;
}

export default function DevoxaLogo({
  size = 36,
  className = "",
  showText = true,
  textClassName = "",
}: DevoxaLogoProps) {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Icon Badge */}
      <div
        className="relative flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm p-1.5 transition-transform duration-200 hover:scale-105 overflow-hidden"
        style={{ width: size, height: size }}
      >
        <img
          src="/devoxa-icon.png"
          alt="Devoxa logo"
          className="w-full h-full object-contain rounded-md"
        />
      </div>

      {/* Brand Text */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold tracking-tight text-zinc-950 dark:text-white leading-tight ${textClassName || "text-[16px]"}`}
            >
              Devoxa
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 leading-none">
              Copilot
            </span>
          </div>
          <span className="font-accent text-[10px] font-medium text-zinc-400 dark:text-zinc-500 tracking-wider uppercase leading-none mt-0.5">
            Compliance Engine
          </span>
        </div>
      )}
    </div>
  );
}
