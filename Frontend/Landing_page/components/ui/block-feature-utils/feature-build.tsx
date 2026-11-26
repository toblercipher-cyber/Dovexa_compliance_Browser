import React from "react";

export default function FeatureBuild({ className = "h-auto w-full" }: { className?: string }) {
  return (
    <div className={`relative flex h-full min-h-[280px] w-full flex-col justify-between overflow-hidden p-6 sm:p-7 ${className}`}>
      <div className="z-10 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          <span className="size-1.5 rounded-full bg-indigo-500 animate-pulse" />
          Full Autonomy
        </div>
        <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Built for the way you build
        </h3>
        <p className="max-w-[280px] text-xs text-muted-foreground sm:text-sm">
          Seamlessly compose agentic workflows with modular blocks and full type safety.
        </p>
      </div>

      <div className="relative mt-4 flex h-32 w-full items-end justify-center gap-3">
        <div className="flex h-24 w-28 flex-col justify-between rounded-xl border border-border bg-background/90 p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" />
            <div className="h-1.5 w-12 rounded-full bg-muted" />
          </div>
          <div className="space-y-1">
            <div className="h-2 w-16 rounded bg-indigo-500/20" />
            <div className="h-2 w-10 rounded bg-muted" />
          </div>
        </div>

        <div className="flex h-32 w-32 -translate-y-2 flex-col justify-between rounded-xl border-2 border-indigo-500/50 bg-background p-3 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-indigo-500" />
              <div className="h-2 w-14 rounded-full bg-foreground/20" />
            </div>
            <span className="rounded bg-indigo-500/10 px-1 py-0.5 text-[9px] font-bold text-indigo-500">v2.0</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 w-20 rounded bg-indigo-500/30" />
            <div className="h-2 w-14 rounded bg-muted" />
            <div className="h-2 w-18 rounded bg-muted/60" />
          </div>
        </div>

        <div className="flex h-24 w-28 flex-col justify-between rounded-xl border border-border bg-background/90 p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" />
            <div className="h-1.5 w-12 rounded-full bg-muted" />
          </div>
          <div className="space-y-1">
            <div className="h-2 w-14 rounded bg-amber-500/20" />
            <div className="h-2 w-8 rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}
