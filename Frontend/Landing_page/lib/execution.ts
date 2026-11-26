/**
 * Single-ticket execution + draft shapes for Tab B.
 *
 * Mirrors `draft_replies` (Devoxa_Technichal_setup.docx Phase 2) and the
 * LangGraph pipeline state in Backend/STATE/state.py, so this swaps onto
 * GET /api/tickets/{id}/draft and POST /api/tickets/{id}/execute later.
 *
 * Everything here is derived deterministically from the ticket id — no
 * Math.random at render time, which would desync server and client markup.
 */

import type { AgentCategory, Ticket, TicketStatus } from "@/lib/tickets";

/** Harness blocks automated display below this. Spec: Devoxa_Copilot.docx §3. */
export const CONFIDENCE_THRESHOLD = 0.85;

export type StepKind =
  | "anamnesis"
  | "router"
  | "retrieval"
  | "specialist"
  | "harness";

export type StepStatus = "done" | "running" | "pending" | "failed";

export interface ExecutionStep {
  id: string;
  kind: StepKind;
  title: string;
  detail: string;
  /** Right-hand readout, e.g. "4 chunks · 312ms" */
  metric: string;
  status: StepStatus;
  latency_ms: number;
  tokens: number;
}

export interface Citation {
  /** knowledge_chunks.id */
  chunk_id: string;
  /** knowledge_chunks.citation_source */
  source: string;
  /** knowledge_chunks.book_title */
  book_title: string;
  category: AgentCategory;
  excerpt: string;
  /** rrf_score from match_knowledge_hybrid */
  rrf_score: number;
  page: number;
}

export interface DraftReply {
  ticket_id: string;
  suggested_draft: string;
  citations: Citation[];
  confidence_score: number;
  harness_status: "passed" | "flagged_for_review";
  harness_rejection_reason: string | null;
  total_tokens: number;
  latency_seconds: number;
  steps: ExecutionStep[];
  anamnesis_matched: boolean;
}

/* ------------------------------------------------------------------ */
/*  Deterministic pseudo-randomness, seeded from the ticket uuid       */
/* ------------------------------------------------------------------ */

function seedFrom(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/*  Source catalogue — the three ingested compliance manuals           */
/* ------------------------------------------------------------------ */

const MANUALS: Record<
  AgentCategory,
  { source: string; book_title: string; excerpts: string[] }
> = {
  technical: {
    source: "Technical Manual v1.0",
    book_title: "Technical Infrastructure & Error Remediation Manual",
    excerpts: [
      "ERR_502_AUTH is raised when the gateway cannot validate a service token against the active signing key. Rotating keys without draining in-flight sessions will surface this for up to 15 minutes.",
      "Remediation: re-issue the service token from the tenant console, then force a key-cache flush via POST /v2/admin/keys/flush before replaying failed requests.",
      "Rate limiting applies per-tenant, not per-key. Bulk export endpoints enforce a stricter ceiling of 10 requests per minute above 50,000 rows.",
      "Webhook signatures are computed over the raw request body. Any re-serialisation between receipt and verification will invalidate the HMAC.",
    ],
  },
  billing: {
    source: "Billing Manual v1.0",
    book_title: "Billing, Subscriptions & Financial Disputes Manual",
    excerpts: [
      "Duplicate charges identified within one billing cycle are refunded in full to the original payment method within 5–7 business days, without requiring a dispute to be opened.",
      "SKU-level billing disputes must reference the invoice line identifier. Agents may not issue credits exceeding the disputed line total without manager approval.",
      "Plan changes from annual to monthly take effect at the next renewal date. Unused annual balance is converted to account credit, never refunded as cash.",
      "Purchase order mismatches are reconciled against the signed order form, which supersedes the generated invoice where the two disagree.",
    ],
  },
  policy: {
    source: "Policy Manual v1.0",
    book_title: "Corporate Policy, Governance & SLA Protocols Manual",
    excerpts: [
      "Section 4.2 — Sustained availability below 99.9% across a calendar month entitles the customer to service credits calculated at 10% of monthly spend per full percentage point below target.",
      "Service credits are the sole and exclusive remedy for availability breaches and must be claimed within 30 days of the affected period.",
      "Data residency: tenant data designated EU remains within eu-central for both primary and failover processing. Cross-region replication is disabled for these tenants by default.",
      "Escalation to a senior reviewer is mandatory where an automated confidence assessment falls below the configured harness threshold.",
    ],
  },
};

/* ------------------------------------------------------------------ */
/*  Builders                                                           */
/* ------------------------------------------------------------------ */

const STEP_BLUEPRINT: {
  kind: StepKind;
  title: string;
  detail: (c: AgentCategory) => string;
}[] = [
  {
    kind: "anamnesis",
    title: "Anamnesis Lookup",
    detail: () => "Searching resolved-ticket memory ≥ 0.90 cosine",
  },
  {
    kind: "router",
    title: "Router Agent",
    detail: (c) => `Groq Llama 3.3 · classified as ${c}`,
  },
  {
    kind: "retrieval",
    title: "Hybrid Retrieval",
    detail: () => "match_knowledge_hybrid · dense + tsvector, RRF fused",
  },
  {
    kind: "specialist",
    title: "Specialist Agent",
    detail: (c) => `${c[0].toUpperCase()}${c.slice(1)} specialist drafting reply`,
  },
  {
    kind: "harness",
    title: "Agent Harness",
    detail: () => "Citation check · code assertion · confidence scoring",
  },
];

function statusesFor(ticketStatus: TicketStatus): StepStatus[] {
  switch (ticketStatus) {
    case "pending":
      return ["pending", "pending", "pending", "pending", "pending"];
    case "processing":
      return ["done", "done", "running", "pending", "pending"];
    case "escalated":
      return ["done", "done", "done", "done", "failed"];
    default: // draft_ready | approved
      return ["done", "done", "done", "done", "done"];
  }
}

export function buildExecution(ticket: Ticket): DraftReply {
  const rng = makeRng(seedFrom(ticket.id));
  const category: AgentCategory = ticket.assigned_agent_category ?? "technical";
  const manual = MANUALS[category];
  const statuses = statusesFor(ticket.status);

  const steps: ExecutionStep[] = STEP_BLUEPRINT.map((b, i) => {
    const latency = Math.round(40 + rng() * 420);
    const tokens = Math.round(120 + rng() * 900);
    const status = statuses[i];
    const metric =
      status === "pending"
        ? "queued"
        : b.kind === "retrieval"
          ? `4 chunks · ${latency}ms`
          : b.kind === "anamnesis"
            ? "no match · " + latency + "ms"
            : `${tokens} tok · ${latency}ms`;
    return {
      id: `${ticket.id}-${b.kind}`,
      kind: b.kind,
      title: b.title,
      detail: b.detail(category),
      metric,
      status,
      latency_ms: status === "pending" ? 0 : latency,
      tokens: status === "pending" || b.kind === "retrieval" ? 0 : tokens,
    };
  });

  const citations: Citation[] = manual.excerpts
    .slice(0, 4)
    .map((excerpt, i) => ({
      chunk_id: `${ticket.id.slice(0, 8)}-c${i + 1}`,
      source: manual.source,
      book_title: manual.book_title,
      category,
      excerpt,
      rrf_score: Number((0.0324 - i * 0.0041 - rng() * 0.0012).toFixed(4)),
      page: Math.round(18 + rng() * 140),
    }))
    .sort((a, b) => b.rrf_score - a.rrf_score);

  const flagged = ticket.status === "escalated";
  const confidence = flagged
    ? Number((0.52 + rng() * 0.3).toFixed(2))
    : Number((0.87 + rng() * 0.12).toFixed(2));

  const totalTokens = steps.reduce((s, x) => s + x.tokens, 0);
  const totalMs = steps.reduce((s, x) => s + x.latency_ms, 0);

  return {
    ticket_id: ticket.id,
    suggested_draft: buildDraft(ticket, category, citations),
    citations,
    confidence_score: confidence,
    harness_status: flagged ? "flagged_for_review" : "passed",
    harness_rejection_reason: flagged
      ? `Confidence ${confidence.toFixed(2)} is below the ${CONFIDENCE_THRESHOLD} threshold; retrieved chunks do not assert every claim in the draft.`
      : null,
    total_tokens: totalTokens,
    latency_seconds: Number((totalMs / 1000).toFixed(2)),
    steps,
    anamnesis_matched: false,
  };
}

function buildDraft(
  ticket: Ticket,
  category: AgentCategory,
  citations: Citation[]
) {
  const name = ticket.client_email.split("@")[0].replace(/[._-]/g, " ");
  const opening =
    category === "billing"
      ? "Thank you for flagging this with our billing team."
      : category === "policy"
        ? "Thank you for your enquiry regarding our governance commitments."
        : "Thanks for the detailed report — we have reproduced what you are seeing.";

  return [
    `Hello ${name},`,
    "",
    opening,
    "",
    citations[0].excerpt,
    "",
    `Based on ${citations[0].source} (p.${citations[0].page}), here is what we propose:`,
    "",
    "1. We have applied the remediation described above against your tenant.",
    "2. You should see the behaviour return to normal within one billing or sync cycle.",
    "3. We will confirm in writing once the change is fully propagated.",
    "",
    `If anything above does not match what you are observing, reply to this thread and it will route straight back to the ${category} specialist queue.`,
    "",
    "Best regards,",
    "Devoxa Enterprise Support",
  ].join("\n");
}
