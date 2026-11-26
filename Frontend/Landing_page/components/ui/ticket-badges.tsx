import * as React from "react";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/tickets";

/**
 * High-visibility status/priority badges for the AG-UI, per the frontend spec:
 * "high-contrast, minimalist dark mode with high-visibility neon status badges".
 *
 * Each badge is a tinted wash plus a saturated hairline ring, so it stays
 * legible against #0a0a0a without shouting as loudly as a solid fill.
 */

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  low: "text-zinc-400 bg-zinc-400/10 ring-zinc-400/25",
  medium: "text-sky-300 bg-sky-400/10 ring-sky-400/30",
  high: "text-amber-300 bg-amber-400/10 ring-amber-400/35",
  urgent: "text-rose-300 bg-rose-500/15 ring-rose-400/45",
};

const STATUS_STYLES: Record<TicketStatus, string> = {
  pending: "text-zinc-400 bg-zinc-400/10 ring-zinc-400/25",
  processing: "text-sky-300 bg-sky-400/10 ring-sky-400/30",
  draft_ready: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/35",
  approved: "text-emerald-200 bg-emerald-500/20 ring-emerald-400/50",
  escalated: "text-rose-300 bg-rose-500/15 ring-rose-400/45",
};

const BASE =
  "font-accent inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-inset whitespace-nowrap";

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  const urgent = priority === "urgent";
  return (
    <span className={cn(BASE, PRIORITY_STYLES[priority], className)}>
      {urgent && (
        <span
          aria-hidden
          className="size-1.5 rounded-full bg-current motion-safe:animate-pulse"
        />
      )}
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  return (
    <span className={cn(BASE, STATUS_STYLES[status], className)}>
      {status === "processing" && (
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          className="motion-safe:animate-spin"
          aria-hidden
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="3"
          />
          <path
            d="M21 12a9 9 0 0 0-9-9"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}
      {STATUS_LABEL[status]}
    </span>
  );
}

const CATEGORY_STYLES: Record<string, string> = {
  technical: "text-violet-300 bg-violet-400/10 ring-violet-400/30",
  billing: "text-teal-300 bg-teal-400/10 ring-teal-400/30",
  policy: "text-indigo-300 bg-indigo-400/10 ring-indigo-400/30",
};

export function CategoryBadge({
  category,
  className,
}: {
  category: string | null;
  className?: string;
}) {
  if (!category) {
    return (
      <span className="font-mono text-[11px] text-zinc-600">unrouted</span>
    );
  }
  return (
    <span
      className={cn(
        "font-mono inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ring-1 ring-inset",
        CATEGORY_STYLES[category] ?? CATEGORY_STYLES.technical,
        className
      )}
    >
      {category}
    </span>
  );
}
