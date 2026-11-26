"use client";

import * as React from "react";
import { Tile } from "@/components/ui/bento-tile";
import {
  PriorityBadge,
  StatusBadge,
  CategoryBadge,
} from "@/components/ui/ticket-badges";
import {
  ConfidenceGauge,
  CitationStack,
  ExecutionStream,
  ApprovePanel,
  CitationCoverage,
} from "@/components/ui/execution-tiles";
import { buildExecution, type DraftReply } from "@/lib/execution";
import { fetchDraft, approveTicket, executeTicket } from "@/lib/api";
import LiveBadge from "@/components/ui/live-badge";
import { formatReceived, ticketRef, type Ticket } from "@/lib/tickets";

/**
 * Tab B — Ticket Execution & Review Workspace (Embedded Runner).
 *
 * Laid out as a bento grid using tiles adapted from web3-bento:
 *   GasTile        -> ConfidenceGauge
 *   CardsTile      -> CitationStack (clickable compliance sources)
 *   ActivityTile   -> ExecutionStream (the Runner)
 *   StakingTile    -> ApprovePanel (action bar)
 *   AllocationTile -> CitationCoverage
 */

export function TicketReview({
  ticket,
  onBackToQueue,
}: {
  ticket: Ticket | null;
  onBackToQueue: () => void;
}) {
  if (!ticket) {
    return (
      <Tile title="Ticket Execution & Review">
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-2xl border border-border bg-muted text-muted-foreground">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M4 7h16M4 12h10M4 17h7" />
            </svg>
          </span>
          <p className="text-[14px] font-semibold text-foreground">
            No ticket selected
          </p>
          <p className="max-w-[420px] text-[13px] leading-relaxed text-muted-foreground">
            Pick a row in the Live Queue Tracker to load its execution stream,
            retrieved sources and suggested draft.
          </p>
          <button
            type="button"
            onClick={onBackToQueue}
            className="mt-1 rounded-xl border border-border px-3.5 py-2 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Go to queue
          </button>
        </div>
      </Tile>
    );
  }

  return <ReviewBody key={ticket.id} ticket={ticket} />;
}

function ReviewBody({ ticket }: { ticket: Ticket }) {
  // key={ticket.id} on the parent remounts this, so per-ticket state resets.
  const [draft, setDraft] = React.useState<DraftReply>(() => buildExecution(ticket));
  const [body, setBody] = React.useState(draft.suggested_draft);
  const [live, setLive] = React.useState<boolean | null>(null);
  const [err, setErr] = React.useState<string | undefined>();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(ticket.status === "approved");
  const [escalated, setEscalated] = React.useState(
    ticket.status === "escalated"
  );

  // Load the real draft, citations and audit trail for this ticket.
  React.useEffect(() => {
    let stop = false;
    const ctrl = new AbortController();
    (async () => {
      try {
        const r = await fetchDraft(ticket, ctrl.signal);
        if (stop) return;
        setDraft(r.data);
        setBody(r.data.suggested_draft);
        setLive(r.live);
        setErr(r.error);
      } catch {
        /* aborted */
      }
    })();
    return () => {
      stop = true;
      ctrl.abort();
    };
  }, [ticket]);

  const reload = React.useCallback(async () => {
    const r = await fetchDraft(ticket);
    setDraft(r.data);
    setBody(r.data.suggested_draft);
    setLive(r.live);
  }, [ticket]);

  const onRun = async () => {
    setBusy("run");
    try {
      await executeTicket(ticket.id);
      await reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const onApprove = async () => {
    setBusy("approve");
    try {
      const r = await approveTicket(ticket.id, body, false);
      setSent(true);
      if (!r.sent) setErr("Approved, but the Zapier webhook is not configured");
      await reload();
    } catch (e) {
      setErr((e as Error).message);
      setSent(true);
    } finally {
      setBusy(null);
    }
  };

  const onEscalate = async () => {
    setBusy("escalate");
    try {
      await approveTicket(ticket.id, undefined, true);
      setEscalated(true);
      await reload();
    } catch (e) {
      setErr((e as Error).message);
      setEscalated((v) => !v);
    } finally {
      setBusy(null);
    }
  };
  const { time, date } = formatReceived(ticket.received_at);
  const edited = body !== draft.suggested_draft;

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
      {/* Client original message */}
      <Tile
        className="lg:col-span-2"
        title="Client Original Message"
        action={
          <span className="flex items-center gap-3">
            <LiveBadge live={live} error={err} label="live" />
            <span className="font-mono text-[11px] text-muted-foreground">
              #{ticketRef(ticket.id)}
            </span>
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
          <CategoryBadge category={ticket.assigned_agent_category} />
          <span className="font-mono ml-auto text-[11px] tabular-nums text-muted-foreground">
            {time} · {date} UTC
          </span>
        </div>
        <p className="mt-3 text-[13px] font-semibold text-foreground">
          {ticket.client_email}
        </p>
        <p className="mt-1 text-[14px] font-semibold leading-snug text-foreground">
          {ticket.subject}
        </p>
        <p className="mt-3 flex-1 whitespace-pre-wrap rounded-2xl bg-muted/50 p-3.5 text-[13px] leading-relaxed text-foreground/85">
          {ticket.body_content}
        </p>
      </Tile>

      {/* Retrieved compliance sources */}
      <CitationStack citations={draft.citations} />

      {/* Confidence */}
      <ConfidenceGauge draft={draft} />

      {/* Draft editor */}
      <Tile
        className="lg:col-span-2 lg:row-span-2"
        title="Suggested Draft"
        action={
          <span className="font-mono text-[11px] text-muted-foreground">
            {edited ? "edited" : "unedited"} · {body.length} chars
          </span>
        }
      >
        <label htmlFor="draft-body" className="sr-only">
          Suggested draft reply
        </label>
        <textarea
          id="draft-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          spellCheck={false}
          className="min-h-[320px] w-full flex-1 resize-y rounded-2xl border border-border bg-background/60 p-4 text-[13px] leading-relaxed text-foreground outline-none transition-colors focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-accent text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Cited sources
          </span>
          {draft.citations.map((c) => (
            <a
              key={c.chunk_id}
              href={`#${c.chunk_id}`}
              className="font-mono rounded-md bg-muted px-2 py-1 text-[10px] text-foreground/80 ring-1 ring-inset ring-border transition-colors hover:bg-muted/70 hover:text-foreground"
            >
              {c.source}
              {c.page > 0 ? ` p.${c.page}` : ""}
            </a>
          ))}
          {edited && (
            <button
              type="button"
              onClick={() => setBody(draft.suggested_draft)}
              className="ml-auto rounded-md px-2 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              Reset to AI draft
            </button>
          )}
        </div>
      </Tile>

      {/* The Runner */}
      <div className="lg:row-span-2">
        <ExecutionStream steps={draft.steps} />
      </div>

      {/* Action bar */}
      <div className="lg:row-span-2">
        <ApprovePanel
          draft={draft}
          sent={sent}
          escalated={escalated}
          busy={busy}
          onRun={onRun}
          onApprove={onApprove}
          onEscalate={onEscalate}
        />
      </div>

      {/* Coverage */}
      <div className="lg:col-span-4">
        <CitationCoverage citations={draft.citations} />
      </div>
    </div>
  );
}

export default TicketReview;
