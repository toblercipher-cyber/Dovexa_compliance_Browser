"use client";

import * as React from "react";
import Link from "next/link";
import QueueTracker from "@/components/ui/queue-tracker";
import TicketReview from "@/components/ui/ticket-review";
import type { Ticket } from "@/lib/tickets";
import { API_URL } from "@/lib/api";

/**
 * Page 2 — AG-UI Operations Workspace.
 *
 * Per the frontend spec this page carries two internal tabs:
 *   Tab A  Live Queue Tracker          — the ticket table
 *   Tab B  Ticket Execution & Review   — the embedded runner
 *
 * Selection lives here so a row click in Tab A loads that ticket into Tab B.
 *
 * Forced dark: the spec calls for a high-contrast #0a0a0a workspace, whereas
 * the marketing page stays light.
 */

type Tab = "queue" | "review";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "queue", label: "Live Queue Tracker", hint: "Tab A" },
  { id: "review", label: "Ticket Execution & Review", hint: "Tab B" },
];

export function WorkspaceShell() {
  const [tab, setTab] = React.useState<Tab>("queue");
  const [selected, setSelected] = React.useState<Ticket | null>(null);

  const openTicket = React.useCallback((t: Ticket) => {
    setSelected(t);
    setTab("review");
  }, []);

  return (
    <div className="dark min-h-screen bg-[#0a0a0a] text-foreground">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Masthead */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 p-1 transition-colors hover:border-white/25"
              aria-label="Back to Devoxa home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/devoxa-icon.png"
                alt=""
                className="size-full rounded-md object-contain"
              />
            </Link>
            <div>
              <h1 className="text-[18px] font-bold leading-tight tracking-tight">
                Operations Workspace
              </h1>
              <p className="font-accent text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                AG-UI Control Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/observability"
              className="font-accent rounded-full border border-border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            >
              Observability
            </Link>
            <span className="font-accent inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span
                className="size-2 rounded-full bg-emerald-400 motion-safe:animate-pulse"
                aria-hidden
              />
              Pipeline Online
            </span>
            <span className="font-mono rounded-full bg-foreground px-3 py-1.5 text-[12px] font-semibold text-background">
              agent@devoxa.ai
            </span>
          </div>
        </header>

        {/* Tab bar */}
        <div
          role="tablist"
          aria-label="Workspace sections"
          className="mb-4 flex flex-wrap gap-1 border-b border-border"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={active}
                aria-controls={`panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={[
                  "relative -mb-px flex items-baseline gap-2 border-b-2 px-3 py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                ].join(" ")}
              >
                <span className="font-accent text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  {t.hint}
                </span>
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Panels */}
        <div
          role="tabpanel"
          id="panel-queue"
          aria-labelledby="tab-queue"
          hidden={tab !== "queue"}
        >
          {tab === "queue" && (
            <QueueTracker selectedId={selected?.id ?? null} onOpen={openTicket} />
          )}
        </div>

        <div
          role="tabpanel"
          id="panel-review"
          aria-labelledby="tab-review"
          hidden={tab !== "review"}
        >
          {tab === "review" && (
            <TicketReview
              ticket={selected}
              onBackToQueue={() => setTab("queue")}
            />
          )}
        </div>

        <p className="mt-6 text-center text-[11px] text-muted-foreground">
          Queue, drafts and approvals are served by the FastAPI pipeline at{" "}
          <span className="font-mono text-foreground">{API_URL}</span>. If it is
          unreachable the tabs fall back to mock data and say so.
        </p>
      </div>
    </div>
  );
}

export default WorkspaceShell;
