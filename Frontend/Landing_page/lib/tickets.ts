/**
 * Ticket shapes for the AG-UI Operations Workspace.
 *
 * These mirror the Supabase `tickets` table defined in
 * Project_details/Devoxa_Technichal_setup.docx (Phase 2) exactly, including the
 * CHECK-constraint value sets, so swapping the mock source for a real
 * `GET /api/tickets/queue` fetch is a one-file change.
 */

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketStatus =
  | "pending"
  | "processing"
  | "draft_ready"
  | "approved"
  | "escalated";

export type AgentCategory = "technical" | "billing" | "policy";

export interface Ticket {
  /** tickets.id — uuid in Supabase */
  id: string;
  /** tickets.client_email */
  client_email: string;
  /** tickets.subject */
  subject: string;
  /** tickets.body_content */
  body_content: string;
  /** tickets.priority */
  priority: TicketPriority;
  /** tickets.status */
  status: TicketStatus;
  /** tickets.assigned_agent_category — null until the Router Agent classifies */
  assigned_agent_category: AgentCategory | null;
  /** tickets.received_at — ISO 8601, UTC */
  received_at: string;
}

export const PRIORITY_ORDER: Record<TicketPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const STATUS_LABEL: Record<TicketStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  draft_ready: "Draft Ready",
  approved: "Approved",
  escalated: "Escalated",
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

/**
 * Fixed timestamps rather than `Date.now()` offsets: the server and the client
 * must render identical markup, and a clock that moves between the two would
 * trip a hydration mismatch.
 */
export const MOCK_TICKETS: Ticket[] = [
  {
    id: "8f14e45f-ceea-467a-9c2b-1d7a4f0e9a11",
    client_email: "devops@acme-industrial.io",
    subject: "[ERR_502_AUTH] API gateway rejecting service tokens since 04:10 UTC",
    body_content:
      "All requests to /v2/ingest return ERR_502_AUTH. Tokens were rotated last night. Production is down for ~400 users.",
    priority: "urgent",
    status: "processing",
    assigned_agent_category: "technical",
    received_at: "2026-11-14T04:12:00Z",
  },
  {
    id: "c9f0f895-fb98-4b91-a0a1-0d3f1b5e7c22",
    client_email: "ap@globex-finance.com",
    subject: "Duplicate charge on invoice #SKU-9921 — refund request",
    body_content:
      "We were billed twice for SKU-9921 on the October statement. Requesting a refund of the duplicate line.",
    priority: "high",
    status: "draft_ready",
    assigned_agent_category: "billing",
    received_at: "2026-11-14T03:48:00Z",
  },
  {
    id: "45c48cce-2e2d-4fbd-aa1f-3b2e9c7d8e33",
    client_email: "legal@northwind-trading.co.uk",
    subject: "Clarification on SLA Section 4.2 uptime credits",
    body_content:
      "Our counsel needs the exact remedy language for a sustained availability breach under Section 4.2.",
    priority: "medium",
    status: "draft_ready",
    assigned_agent_category: "policy",
    received_at: "2026-11-14T02:31:00Z",
  },
  {
    id: "d3d94468-02a4-4c1c-b3a1-9c7f2e1a4b44",
    client_email: "platform@initech.dev",
    subject: "Webhook retries exhausted — signature mismatch on replay",
    body_content:
      "Replayed webhooks fail HMAC verification. Signing secret has not changed on our side.",
    priority: "high",
    status: "escalated",
    assigned_agent_category: "technical",
    received_at: "2026-11-14T01:57:00Z",
  },
  {
    id: "6512bd43-d9ca-4e4d-9e1b-7a2c5f8d3e55",
    client_email: "billing@umbrella-health.org",
    subject: "Switch annual plan to monthly before next renewal",
    body_content:
      "We want to move from the annual Enterprise plan to monthly billing ahead of the 1 December renewal.",
    priority: "low",
    status: "approved",
    assigned_agent_category: "billing",
    received_at: "2026-11-13T23:14:00Z",
  },
  {
    id: "c20ad4d7-6fe9-4f1a-b2c3-8e4a1d9f2c66",
    client_email: "security@stark-aero.com",
    subject: "Data residency guarantees for EU tenant workloads",
    body_content:
      "Need written confirmation that EU tenant data never leaves eu-central during failover.",
    priority: "high",
    status: "pending",
    assigned_agent_category: null,
    received_at: "2026-11-13T22:02:00Z",
  },
  {
    id: "aab32389-22bc-4a7e-8f2d-5c1b9e7a3d77",
    client_email: "it-support@wayne-logistics.com",
    subject: "Rate limit 429s on bulk export endpoint",
    body_content:
      "Bulk exports over 50k rows now return 429 consistently. Was working last week.",
    priority: "medium",
    status: "processing",
    assigned_agent_category: "technical",
    received_at: "2026-11-13T20:45:00Z",
  },
  {
    id: "9bf31c7f-f062-4bc7-9e2a-1f4d8c3b5a88",
    client_email: "procurement@soylent-foods.com",
    subject: "Purchase order mismatch against Q4 subscription total",
    body_content:
      "PO-44821 was raised for a different amount than the Q4 invoice. Please reconcile.",
    priority: "low",
    status: "pending",
    assigned_agent_category: null,
    received_at: "2026-11-13T18:20:00Z",
  },
  {
    id: "c74d97b0-1eae-4b11-b3c9-7a2e5f1d8c99",
    client_email: "cto@hooli-labs.ai",
    subject: "Escalation: repeated harness flags on compliance drafts",
    body_content:
      "Three of our tickets came back flagged for review. We need an explanation of the confidence scoring.",
    priority: "urgent",
    status: "escalated",
    assigned_agent_category: "policy",
    received_at: "2026-11-13T16:08:00Z",
  },
  {
    id: "70efdf2e-c9b0-4a9f-8d1e-3c7b2a5f9e00",
    client_email: "ops@vehement-capital.com",
    subject: "SSO metadata refresh breaking SAML assertion",
    body_content:
      "After the IdP metadata refresh, SAML assertions are rejected with an audience restriction error.",
    priority: "medium",
    status: "approved",
    assigned_agent_category: "technical",
    received_at: "2026-11-13T14:33:00Z",
  },
];

/** Deterministic on both server and client: fixed locale, fixed time zone. */
const TIME_FMT = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  hour12: false,
});

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

export function formatReceived(iso: string) {
  const d = new Date(iso);
  return { time: TIME_FMT.format(d), date: DATE_FMT.format(d) };
}

/** Short ticket reference for the operator, derived from the uuid. */
export function ticketRef(id: string) {
  return id.slice(0, 8).toUpperCase();
}

export function countByStatus(tickets: Ticket[]) {
  return tickets.reduce<Record<string, number>>((acc, t) => {
    acc[t.status] = (acc[t.status] ?? 0) + 1;
    return acc;
  }, {});
}
