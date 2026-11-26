import React from "react";

export default function FeatureMotion({ className = "h-auto w-full" }: { className?: string }) {
  return (
    <div className={`relative flex h-full min-h-[264px] w-full flex-col justify-between overflow-hidden p-6 sm:p-7 ${className}`}>
      <div className="z-10 space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
          Smooth animations with motion
        </h3>
        <p className="text-xs text-muted-foreground sm:text-[13px]">
          Physics-based spring dynamics and 60fps gesture interactions.
        </p>
      </div>

      <div className="relative mt-2 flex h-32 w-full items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 300 120"
          fill="none"
          className="h-full w-full"
        >
          <path
            d="M 10 90 Q 75 10, 150 60 T 290 30"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="3"
            strokeDasharray="6 6"
          />
          <path
            d="M 10 80 Q 75 20, 150 70 T 290 40"
            fill="none"
            stroke="url(#motionGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="motionGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="70" r="6" fill="#EC4899" className="animate-pulse" />
          <circle cx="290" cy="40" r="5" fill="#3B82F6" />
        </svg>

        <div className="absolute right-4 bottom-2 rounded-lg border border-border/80 bg-background/90 px-2.5 py-1 text-[11px] font-mono font-medium text-foreground shadow-sm">
          spring(stiffness: 120)
        </div>
      </div>
    </div>
  );
}
