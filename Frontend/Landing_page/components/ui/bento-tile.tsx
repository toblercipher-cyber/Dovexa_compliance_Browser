"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Bento shell primitives for the AG-UI workspace.
 *
 * Lifted from the vendored `web3-bento.tsx` so the two share one visual
 * language (26px radius, hairline border, card surface, muted section titles)
 * while that file stays untouched and re-pullable from 21st.dev.
 */

export function Tile({
  title,
  action,
  className,
  bodyClassName,
  style,
  children,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-border bg-card p-5 text-card-foreground",
        className
      )}
      style={style}
    >
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <h3 className="font-accent text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
              {title}
            </h3>
          )}
          {action}
        </header>
      )}
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

export function Pills<T extends string>({
  value,
  options,
  onChange,
  label,
  renderLabel,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  label: string;
  renderLabel?: (v: T) => React.ReactNode;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex flex-wrap rounded-full border border-border p-0.5"
    >
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={o === value}
          onClick={() => onChange(o)}
          className={cn(
            "font-accent rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            o === value
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {renderLabel ? renderLabel(o) : o}
        </button>
      ))}
    </div>
  );
}

/** Compact metric readout used across the workspace header strip. */
export function Stat({
  label,
  value,
  tone = "default",
  hint,
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "positive" | "warning" | "danger";
  hint?: React.ReactNode;
}) {
  const toneClass = {
    default: "text-foreground",
    positive: "text-emerald-300",
    warning: "text-amber-300",
    danger: "text-rose-300",
  }[tone];

  return (
    <div className="min-w-0">
      <p className="font-accent text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-mono text-[26px] font-semibold leading-none tabular-nums",
          toneClass
        )}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
