"use client";

import * as React from "react";
import { Tile } from "@/components/ui/bento-tile";
import { cn } from "@/lib/utils";
import {
  CONFIDENCE_THRESHOLD,
  type Citation,
  type DraftReply,
  type ExecutionStep,
  type StepKind,
} from "@/lib/execution";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function useMounted() {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return on;
}

/* ================================================================== */
/*  Confidence gauge — adapted from web3-bento GasTile                 */
/* ================================================================== */

export function ConfidenceGauge({ draft }: { draft: DraftReply }) {
  const mounted = useMounted();
  const score = draft.confidence_score;
  const passed = draft.harness_status === "passed";
  const t = mounted ? Math.min(1, Math.max(0, score)) : 0;
  const R = 62;
  const len = Math.PI * R;
  const angle = -90 + t * 180;
  // Where the 0.85 harness cut-off sits on the same arc.
  const markAngle = -90 + CONFIDENCE_THRESHOLD * 180;
  const accent = passed ? "oklch(0.78 0.17 155)" : "oklch(0.68 0.19 20)";

  return (
    <Tile
      title="Confidence"
      action={
        <span className="font-mono text-[11px] text-muted-foreground">
          harness
        </span>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="relative" style={{ width: 150, height: 86 }}>
          <svg width="150" height="86" viewBox="0 0 150 86" aria-hidden>
            <path
              d="M 13 78 A 62 62 0 0 1 137 78"
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              style={{ stroke: "var(--color-muted)" }}
            />
            <path
              d="M 13 78 A 62 62 0 0 1 137 78"
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={len}
              style={{
                stroke: accent,
                strokeDashoffset: len * (1 - t),
                transition: `stroke-dashoffset 900ms ${EASE}`,
              }}
            />
            {/* 0.85 threshold marker */}
            <g
              style={{ transform: `rotate(${markAngle}deg)`, transformOrigin: "75px 78px" }}
            >
              <line
                x1="75"
                y1="22"
                x2="75"
                y2="12"
                strokeWidth="2"
                strokeLinecap="round"
                style={{ stroke: "var(--color-muted-foreground)" }}
              />
            </g>
            <g
              style={{
                transform: `rotate(${angle}deg)`,
                transformOrigin: "75px 78px",
                transition: `transform 900ms ${EASE}`,
              }}
            >
              <line
                x1="75"
                y1="78"
                x2="75"
                y2="30"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{ stroke: "var(--color-foreground)" }}
              />
            </g>
            <circle cx="75" cy="78" r="5" style={{ fill: "var(--color-foreground)" }} />
          </svg>
        </div>
        <p className="mt-2 font-mono text-[26px] font-semibold leading-none tabular-nums">
          {score.toFixed(2)}
        </p>
        <p className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground">
          threshold {CONFIDENCE_THRESHOLD.toFixed(2)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3">
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">Tokens</p>
          <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums">
            {draft.total_tokens
              ? draft.total_tokens.toLocaleString("en-US")
              : "—"}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">Latency</p>
          <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums">
            {draft.latency_seconds ? `${draft.latency_seconds}s` : "—"}
          </p>
        </div>
      </div>
    </Tile>
  );
}

/* ================================================================== */
/*  Citation stack — adapted from web3-bento CardsTile                 */
/* ================================================================== */

const CATEGORY_FACE: Record<
  string,
  { color: string; color2: string; ink: string }
> = {
  technical: {
    color: "oklch(0.78 0.13 285)",
    color2: "oklch(0.62 0.16 290)",
    ink: "oklch(0.21 0.06 290)",
  },
  billing: {
    color: "oklch(0.82 0.12 190)",
    color2: "oklch(0.66 0.14 195)",
    ink: "oklch(0.21 0.05 200)",
  },
  policy: {
    color: "oklch(0.79 0.12 255)",
    color2: "oklch(0.63 0.15 265)",
    ink: "oklch(0.2 0.06 265)",
  },
};

export function CitationStack({ citations }: { citations: Citation[] }) {
  const [order, setOrder] = React.useState(() =>
    citations.map((c) => c.chunk_id)
  );
  const mounted = useMounted();

  // Reset the fan whenever a different ticket's citations arrive.
  React.useEffect(() => {
    setOrder(citations.map((c) => c.chunk_id));
  }, [citations]);

  const PEEK = 42;

  // `order` is state, so on the render where a different ticket's citations
  // arrive it still holds the previous ids. Reconcile during render rather
  // than waiting for the effect below, otherwise the lookup returns undefined.
  const ids = citations.map((c) => c.chunk_id);
  const kept = order.filter((id) => ids.includes(id));
  const ordered = kept.length === ids.length ? kept : ids;

  const depth = ordered.length - 1;
  const front =
    citations.find((c) => c.chunk_id === ordered[ordered.length - 1]) ??
    citations[0];

  if (!citations.length || !front) return null;

  return (
    <Tile
      title={
        <span>
          Sources <sup className="font-mono text-[10px]">{citations.length}</sup>
        </span>
      }
      bodyClassName="gap-0"
    >
      <div className="relative -mx-5 -mb-5 flex flex-1 flex-col justify-end overflow-hidden pt-1">
        <div className="relative">
          {ordered.map((id, pos) => {
            const c = citations.find((x) => x.chunk_id === id);
            if (!c) return null;
            const fromFront = ordered.length - 1 - pos;
            const isFront = fromFront === 0;
            const face = CATEGORY_FACE[c.category] ?? CATEGORY_FACE.technical;
            return (
              <button
                key={id}
                type="button"
                onClick={() =>
                  !isFront && setOrder((o) => [...o.filter((x) => x !== id), id])
                }
                aria-label={`${c.source} page ${c.page}${isFront ? ", selected" : ", bring to front"}`}
                aria-pressed={isFront}
                className="absolute left-1/2 block w-[calc(100%-32px)] max-w-[300px] rounded-[12px] p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{
                  top: (depth - fromFront) * PEEK,
                  zIndex: pos + 1,
                  transform: `translateX(-50%) scale(${1 - fromFront * 0.055}) translateY(${mounted ? 0 : 20}px)`,
                  transformOrigin: "top center",
                  opacity: mounted ? 1 : 0,
                  color: face.ink,
                  boxShadow: "0 -10px 28px -14px oklch(0 0 0 / 0.75)",
                  transition: `top 650ms cubic-bezier(0.34, 1.35, 0.64, 1), transform 650ms cubic-bezier(0.34, 1.35, 0.64, 1), opacity 500ms ease ${pos * 90}ms`,
                  cursor: isFront ? "default" : "pointer",
                }}
              >
                <span
                  className="relative block w-full"
                  style={{ paddingTop: "52%" }}
                >
                  <span className="absolute inset-0 block">
                    <span
                      aria-hidden
                      className="absolute inset-0 overflow-hidden rounded-[12px]"
                      style={{
                        backgroundImage: [
                          "linear-gradient(180deg, oklch(1 0 0 / 0.3) 0%, transparent 34%)",
                          `radial-gradient(110% 90% at 100% 0%, ${face.color2} 0%, transparent 60%)`,
                          `linear-gradient(135deg, ${face.color} 0%, ${face.color2} 100%)`,
                        ].join(", "),
                        boxShadow:
                          "inset 0 1px 0 oklch(1 0 0 / 0.5), inset 0 0 0 1px oklch(1 0 0 / 0.16)",
                      }}
                    />
                    <span className="relative flex items-start justify-between gap-3 px-4 pt-3.5">
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[12px] font-bold tracking-tight">
                          {c.source}
                        </span>
                        <span className="font-mono mt-0.5 text-[10px] opacity-75">
                          {c.page > 0 ? `p.${c.page} · ` : ""}
                          {String(c.chunk_id).slice(0, 8)}
                        </span>
                      </span>
                      <span className="font-mono shrink-0 rounded-full bg-black/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                        {c.rrf_score.toFixed(4)}
                      </span>
                    </span>
                  </span>
                </span>
              </button>
            );
          })}

          <div
            aria-hidden
            className="invisible mx-auto w-[calc(100%-32px)] max-w-[300px] shrink-0"
            style={{ marginTop: depth * PEEK }}
          >
            <div style={{ paddingTop: "26%" }} />
          </div>
        </div>

        {/* Frosted panel: the selected source's excerpt */}
        <div
          className="relative z-10 flex shrink-0 flex-col justify-end gap-1 px-5 pb-4 pt-3"
          style={{
            minHeight: 104,
            background: "color-mix(in oklch, var(--color-card) 72%, transparent)",
            backdropFilter: "blur(18px) saturate(1.3)",
            WebkitBackdropFilter: "blur(18px) saturate(1.3)",
            borderTop:
              "1px solid color-mix(in oklch, var(--color-foreground) 10%, transparent)",
          }}
          aria-live="polite"
        >
          <p className="font-accent text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {front.book_title}
          </p>
          <p className="line-clamp-3 text-[11px] leading-relaxed text-foreground/85">
            {front.excerpt}
          </p>
        </div>
      </div>
    </Tile>
  );
}

/* ================================================================== */
/*  Execution stream — adapted from web3-bento ActivityTile            */
/* ================================================================== */

function StepIcon({ kind }: { kind: StepKind }) {
  const p = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (kind === "anamnesis")
    return (
      <svg {...p}>
        <path d="M12 8v4l3 2M3 12a9 9 0 1 0 2.6-6.4M3 4v4h4" />
      </svg>
    );
  if (kind === "router")
    return (
      <svg {...p}>
        <path d="M7 7h12l-3-3M17 17H5l3 3" />
      </svg>
    );
  if (kind === "retrieval")
    return (
      <svg {...p}>
        <path d="m21 21-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
      </svg>
    );
  if (kind === "specialist")
    return (
      <svg {...p}>
        <path d="M12 3 4 7l8 4 8-4-8-4ZM4 12l8 4 8-4M4 17l8 4 8-4" />
      </svg>
    );
  return (
    <svg {...p}>
      <path d="M12 3 4 6v6c0 4.4 3.4 8.2 8 9 4.6-.8 8-4.6 8-9V6l-8-3Zm-2.5 9 2 2 4-4" />
    </svg>
  );
}

const STEP_TONE: Record<string, string> = {
  done: "text-emerald-400",
  running: "text-sky-300",
  pending: "text-zinc-500",
  failed: "text-rose-400",
};

export function ExecutionStream({ steps }: { steps: ExecutionStep[] }) {
  const mounted = useMounted();
  return (
    <Tile
      title="Agent Execution Stream"
      action={
        <span className="font-mono text-[11px] text-muted-foreground">
          langgraph
        </span>
      }
    >
      <ol className="relative -my-1">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className="relative flex gap-3 py-2"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "none" : "translateY(6px)",
              transition: `opacity 500ms ease ${200 + i * 80}ms, transform 500ms ${EASE} ${200 + i * 80}ms`,
            }}
          >
            {/* connector rail */}
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className="absolute left-[17px] top-[38px] bottom-0 w-px bg-border"
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-9 shrink-0 place-items-center rounded-xl bg-muted",
                STEP_TONE[s.status]
              )}
            >
              {s.status === "running" ? (
                <svg
                  width="16"
                  height="16"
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
              ) : (
                <StepIcon kind={s.kind} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {s.title}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {s.detail}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={cn(
                  "font-mono text-[10px] font-semibold uppercase tracking-wide",
                  STEP_TONE[s.status]
                )}
              >
                {s.status}
              </p>
              <p className="font-mono mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                {s.metric}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Tile>
  );
}

/* ================================================================== */
/*  Action bar — adapted from web3-bento StakingTile (solid accent)    */
/* ================================================================== */

export function ApprovePanel({
  draft,
  onApprove,
  onEscalate,
  onRun,
  sent,
  escalated,
  busy = null,
}: {
  draft: DraftReply;
  onApprove: () => void;
  onEscalate: () => void;
  /** Re-run POST /api/tickets/{id}/execute. */
  onRun?: () => void;
  sent: boolean;
  escalated: boolean;
  busy?: string | null;
}) {
  const passed = draft.harness_status === "passed";
  const accent = passed ? "oklch(0.86 0.19 150)" : "oklch(0.8 0.15 40)";
  const ink = passed ? "oklch(0.24 0.06 155)" : "oklch(0.26 0.07 45)";
  const pct = Math.round(draft.confidence_score * 100);

  return (
    <section
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[26px] p-5"
      style={{ background: accent, color: ink }}
    >
      <header className="flex items-center justify-between">
        <h3 className="font-accent text-[12px] font-semibold uppercase tracking-wider opacity-75">
          Harness
        </h3>
        <span
          className="font-mono flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
          style={{ background: "oklch(0.2 0.05 150 / 0.14)" }}
        >
          <span
            className="size-1.5 rounded-full"
            style={{ background: ink }}
            aria-hidden
          />
          {passed ? "passed" : "flagged"}
        </span>
      </header>

      <p className="font-mono mt-5 text-[52px] font-semibold leading-none tracking-[-0.05em] tabular-nums">
        {pct}
        <span className="text-[22px]">%</span>
      </p>
      <p className="mt-1 text-[12px] font-semibold opacity-70">
        confidence · threshold {Math.round(CONFIDENCE_THRESHOLD * 100)}%
      </p>

      {draft.harness_rejection_reason && (
        <div
          className="mt-5 rounded-2xl p-3 text-[11px] leading-relaxed"
          style={{ background: "oklch(0.2 0.05 60 / 0.12)" }}
        >
          {draft.harness_rejection_reason}
        </div>
      )}

      <dl className="mt-4 space-y-1.5 text-[12px]">
        {[
          ["Citations", String(draft.citations.length)],
          ["Tokens", draft.total_tokens ? draft.total_tokens.toLocaleString("en-US") : "—"],
          ["Latency", draft.latency_seconds ? `${draft.latency_seconds}s` : "—"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="opacity-70">{k}</dt>
            <dd className="font-mono font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto pt-6">
        <button
          type="button"
          onClick={onApprove}
          disabled={sent || escalated || busy !== null}
          className="w-full rounded-2xl py-3 text-sm font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
          style={{
            background: ink,
            color: accent,
            opacity: sent || escalated ? 0.55 : 1,
          }}
        >
          {busy === "approve" ? "Sending…" : sent ? "Sent via Zapier" : "Approve & Send via Zapier"}
        </button>
        <button
          type="button"
          onClick={onEscalate}
          disabled={sent || busy !== null}
          aria-pressed={escalated}
          className="mt-2 w-full rounded-2xl border py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
          style={{
            borderColor: "oklch(0.2 0.05 150 / 0.3)",
            background: escalated ? "oklch(0.2 0.05 150 / 0.16)" : "transparent",
            opacity: sent ? 0.5 : 1,
          }}
        >
          {busy === "escalate" ? "Escalating…" : escalated ? "Escalated to manager" : "Escalate"}
        </button>
        {onRun && (
          <button
            type="button"
            onClick={onRun}
            disabled={busy !== null}
            className="mt-2 w-full rounded-2xl py-2 text-[12px] font-semibold underline-offset-2 transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            style={{ color: ink, opacity: 0.75 }}
          >
            {busy === "run" ? "Running pipeline…" : "Re-run pipeline"}
          </button>
        )}
        <p className="mt-2 text-center text-[10px] opacity-60">
          Approve posts to /api/tickets/&#123;id&#125;/approve; the outbound email
          requires ZAPIER_WEBHOOK_URL to be set.
        </p>
      </div>
    </section>
  );
}

/* ================================================================== */
/*  Citation coverage — adapted from web3-bento AllocationTile         */
/* ================================================================== */

export function CitationCoverage({ citations }: { citations: Citation[] }) {
  const mounted = useMounted();
  const [hover, setHover] = React.useState<number | null>(null);
  const total = citations.reduce((s, c) => s + c.rrf_score, 0);
  const colors = [
    "oklch(0.86 0.19 150)",
    "oklch(0.74 0.12 300)",
    "oklch(0.78 0.04 280)",
    "oklch(0.6 0.03 280)",
  ];

  if (!citations.length) return null;

  return (
    <Tile title="Citation Coverage">
      <div className="flex items-baseline gap-2">
        <p className="font-mono text-[22px] font-semibold tabular-nums">
          {citations.length}
        </p>
        <p className="text-[12px] text-muted-foreground">
          chunks fused by RRF, weighted by score
        </p>
      </div>

      <div
        className="mt-4 flex h-9 gap-1"
        onPointerLeave={() => setHover(null)}
      >
        {citations.map((c, i) => (
          <span
            key={c.chunk_id}
            onPointerEnter={() => setHover(i)}
            className="rounded-[8px]"
            style={{
              flexBasis: mounted
                ? `${(c.rrf_score / total) * 100}%`
                : `${100 / citations.length}%`,
              background: colors[i % colors.length],
              opacity: hover === null || hover === i ? 1 : 0.3,
              transition: `flex-basis 1000ms ${EASE} ${200 + i * 60}ms, opacity 200ms ease`,
            }}
            aria-hidden
          />
        ))}
      </div>

      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {citations.map((c, i) => (
          <li
            key={c.chunk_id}
            className="flex items-center justify-between gap-2 text-[12px]"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ background: colors[i % colors.length] }}
                aria-hidden
              />
              <span className="truncate">
                {c.source}{" "}
                {c.page > 0 && (
                  <span className="font-mono text-muted-foreground">
                    p.{c.page}
                  </span>
                )}
              </span>
            </span>
            <span className="font-mono shrink-0 tabular-nums text-muted-foreground">
              {c.rrf_score.toFixed(4)}
            </span>
          </li>
        ))}
      </ul>
    </Tile>
  );
}
