"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { API_URL } from "@/lib/api";

/**
 * States which data the surface is showing. Without this the mock fallback
 * would be indistinguishable from real backend data.
 */
export function LiveBadge({
  live,
  label = "supabase",
  error,
  className,
}: {
  live: boolean | null;
  label?: string;
  error?: string;
  className?: string;
}) {
  const pending = live === null;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      title={
        pending
          ? "Connecting…"
          : live
            ? `Live from ${API_URL}`
            : `API unreachable (${error ?? "no response"}) — showing mock data`
      }
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          pending
            ? "bg-zinc-500"
            : live
              ? "bg-emerald-400 motion-safe:animate-pulse"
              : "bg-amber-400"
        )}
      />
      <span
        className={cn(
          "font-mono text-[10px]",
          pending ? "text-zinc-500" : live ? "text-emerald-400" : "text-amber-400"
        )}
      >
        {pending ? "connecting" : live ? label : "mock data"}
      </span>
    </span>
  );
}

export default LiveBadge;
