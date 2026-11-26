"use client";

import * as React from "react";
import { Tile, Pills, Stat } from "@/components/ui/bento-tile";
import {
  PriorityBadge,
  StatusBadge,
  CategoryBadge,
} from "@/components/ui/ticket-badges";
import { fetchQueue } from "@/lib/api";
import LiveBadge from "@/components/ui/live-badge";
import {
  MOCK_TICKETS,
  PRIORITY_ORDER,
  STATUS_LABEL,
  countByStatus,
  formatReceived,
  ticketRef,
  type Ticket,
  type TicketStatus,
} from "@/lib/tickets";

/* ------------------------------------------------------------------ */
/*  Tab A — Live Queue Tracker                                         */
/* ------------------------------------------------------------------ */

const FILTERS = [
  "all",
  "pending",
  "processing",
  "draft_ready",
  "approved",
  "escalated",
] as const;
type Filter = (typeof FILTERS)[number];

export function QueueTracker({
  tickets: initial = MOCK_TICKETS,
  selectedId = null,
  onOpen,
}: {
  /** Seed rows, replaced by the first successful poll. */
  tickets?: Ticket[];
  /** Ticket currently loaded in Tab B, highlighted here. */
  selectedId?: string | null;
  /** Row click — hands the ticket to Tab B. */
  onOpen?: (ticket: Ticket) => void;
}) {
  const [tickets, setTickets] = React.useState(initial);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [pulse, setPulse] = React.useState<string | null>(null);
  const [live, setLive] = React.useState<boolean | null>(null);
  const [err, setErr] = React.useState<string | undefined>();

  // Poll GET /api/tickets/queue. Rows that changed status since the previous
  // poll flash, which is how the operator sees the pipeline advance.
  React.useEffect(() => {
    let stop = false;
    const ctrl = new AbortController();

    const tick = async () => {
      try {
        const r = await fetchQueue(ctrl.signal);
        if (stop) return;
        setLive(r.live);
        setErr(r.error);
        setTickets((prev) => {
          if (r.live) {
            const was = new Map(prev.map((t) => [t.id, t.status]));
            const changed = r.data.find(
              (t) => was.has(t.id) && was.get(t.id) !== t.status
            );
            if (changed) setPulse(changed.id);
            return r.data;
          }
          return prev;
        });
      } catch {
        /* aborted */
      }
    };

    tick();
    const id = window.setInterval(tick, 5000);
    return () => {
      stop = true;
      ctrl.abort();
      window.clearInterval(id);
    };
  }, []);

  React.useEffect(() => {
    if (!pulse) return;
    const t = window.setTimeout(() => setPulse(null), 1400);
    return () => window.clearTimeout(t);
  }, [pulse]);

  const counts = React.useMemo(() => countByStatus(tickets), [tickets]);

  const rows = React.useMemo(() => {
    const list =
      filter === "all" ? tickets : tickets.filter((t) => t.status === filter);
    return [...list].sort(
      (a, b) =>
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        b.received_at.localeCompare(a.received_at)
    );
  }, [tickets, filter]);

  const open = counts.pending ?? 0;
  const inFlight = counts.processing ?? 0;
  const ready = counts.draft_ready ?? 0;
  const escalated = counts.escalated ?? 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Queue summary */}
      <Tile className="shrink-0">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label="Awaiting Router" value={open} hint="status = pending" />
          <Stat
            label="In Pipeline"
            value={inFlight}
            tone="default"
            hint="LangGraph executing"
          />
          <Stat
            label="Draft Ready"
            value={ready}
            tone="positive"
            hint="awaiting human review"
          />
          <Stat
            label="Escalated"
            value={escalated}
            tone={escalated > 0 ? "danger" : "default"}
            hint="harness flagged"
          />
        </div>
      </Tile>

      {/* Queue table */}
      <Tile
        title={
          <span className="flex items-center gap-2">
            Live Queue Tracker
            <span className="normal-case tracking-normal">
              <LiveBadge live={live} error={err} label="supabase sync" />
            </span>
          </span>
        }
        action={
          <Pills
            label="Filter by status"
            value={filter}
            options={FILTERS}
            onChange={setFilter}
            renderLabel={(f) =>
              f === "all" ? `All ${tickets.length}` : STATUS_LABEL[f]
            }
          />
        }
        bodyClassName="gap-0"
      >
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-y border-border">
                <th
                  scope="col"
                  className="font-accent px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Client Email
                </th>
                <th
                  scope="col"
                  className="font-accent px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Subject
                </th>
                <th
                  scope="col"
                  className="font-accent px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Priority
                </th>
                <th
                  scope="col"
                  className="font-accent px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="font-accent px-5 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Received
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const { time, date } = formatReceived(t.received_at);
                const isSelected = selectedId === t.id;
                return (
                  <tr
                    key={t.id}
                    onClick={() => onOpen?.(t)}
                    aria-selected={isSelected}
                    title="Open in Ticket Execution & Review"
                    className={[
                      "cursor-pointer border-b border-border/60 align-middle transition-colors",
                      isSelected ? "bg-muted/60" : "hover:bg-muted/40",
                      pulse === t.id
                        ? "bg-emerald-400/10 transition-colors duration-700"
                        : "",
                    ].join(" ")}
                  >
                    <td className="px-5 py-3">
                      <span className="block truncate text-[13px] font-semibold text-foreground">
                        {t.client_email}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          #{ticketRef(t.id)}
                        </span>
                        <CategoryBadge category={t.assigned_agent_category} />
                      </span>
                    </td>
                    <td className="max-w-[320px] px-3 py-3">
                      <span className="block truncate text-[13px] text-foreground/90">
                        {t.subject}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="block font-mono text-[13px] tabular-nums text-foreground">
                        {time}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {date} UTC
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">
            No tickets with status{" "}
            <span className="font-mono text-foreground">{filter}</span>.
          </p>
        )}

        <p className="mt-4 px-5 text-[11px] text-muted-foreground">
          Showing{" "}
          <span className="font-mono tabular-nums text-foreground">
            {rows.length}
          </span>{" "}
          of{" "}
          <span className="font-mono tabular-nums text-foreground">
            {tickets.length}
          </span>{" "}
          tickets · sorted by priority, then most recent
        </p>
      </Tile>
    </div>
  );
}

export default QueueTracker;
