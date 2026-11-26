/**
 * Page 3 — System Health & AI Observability data model.
 *
 * Shaped to what GET /api/analytics/tokens-and-health would aggregate out of
 * the Supabase `tickets`, `draft_replies` and `audit_logs` tables.
 *
 * Covers exactly the three components in the frontend spec:
 *   1. Operational Metrics Cards — Total Email Volume, Resolution Ratio,
 *      Total Tokens Burned (Prompt + Completion), Average Latency
 *   2. Analytics Charts — Execution breakdown (Approved vs Escalated vs
 *      Pending) and Token Burn paired with Harness flagged events
 *   3. Live Audit Log Feed — agent actions, confidence scores, warnings
 *
 * All values are fixed, not clock- or random-derived, so server and client
 * render identical markup.
 */

export type AgentName =
  | "RouterAgent"
  | "SpecialistAgent"
  | "AccountSpecialistAgent"
  | "PolicySupportAgent"
  | "AgentHarness"
  | "AnamnesisRetriever";

export type AuditLevel = "info" | "warning" | "error";

/** One row of `audit_logs`, plus the confidence the UI shows alongside it. */
export interface AuditLog {
  id: string;
  ticket_ref: string;
  agent_name: AgentName;
  action_taken: string;
  reasoning_log: string;
  confidence: number | null;
  level: AuditLevel;
  /** Seconds before "now" — rendered as a relative age on the client only. */
  age_seconds: number;
}

/** Component 2a — daily execution breakdown. */
export interface ExecutionDay {
  /** Short weekday / date label. */
  label: string;
  approved: number;
  escalated: number;
  pending: number;
}

/** Component 2b — token burn paired with harness flaw events. */
export interface BurnPoint {
  label: string;
  /** Thousands of prompt tokens. */
  prompt: number;
  /** Thousands of completion tokens. */
  completion: number;
  /** Harness flagged/error events in that bucket. */
  flagged: number;
}

export interface CategoryStat {
  category: "technical" | "billing" | "policy";
  label: string;
  tickets: number;
  share: number;
  avg_confidence: number;
  /** 7-day ticket counts for the sparkline. */
  spark: number[];
}

export interface ObservabilityData {
  /** Component 1 */
  totals: {
    email_volume: number;
    email_volume_delta: number;
    resolved: number;
    escalated: number;
    pending: number;
    prompt_tokens: number;
    completion_tokens: number;
    avg_latency_seconds: number;
    latency_budget_seconds: number;
  };
  /** Component 2a */
  execution: ExecutionDay[];
  /** Component 2b */
  burn: BurnPoint[];
  /** Harness outcomes gauge */
  harness: { passed: number; flagged: number; pending: number };
  categories: CategoryStat[];
  /** Component 3 */
  audit: AuditLog[];
}

export const STATUS_COLORS = {
  approved: "#8CF2B4",
  escalated: "#FF8A8A",
  pending: "#FFFFFF",
} as const;

export const OBSERVABILITY: ObservabilityData = {
  totals: {
    email_volume: 4827,
    email_volume_delta: 12.4,
    resolved: 4106,
    escalated: 391,
    pending: 330,
    prompt_tokens: 1_842_000,
    completion_tokens: 613_400,
    avg_latency_seconds: 1.18,
    latency_budget_seconds: 3,
  },

  execution: [
    { label: "Mon", approved: 112, escalated: 14, pending: 9 },
    { label: "Tue", approved: 138, escalated: 11, pending: 12 },
    { label: "Wed", approved: 126, escalated: 22, pending: 7 },
    { label: "Thu", approved: 151, escalated: 9, pending: 15 },
    { label: "Fri", approved: 167, escalated: 18, pending: 11 },
    { label: "Sat", approved: 74, escalated: 6, pending: 4 },
    { label: "Sun", approved: 61, escalated: 4, pending: 6 },
  ],

  // Prompt + completion tokens (thousands) above the axis, flagged events below.
  burn: [
    { label: "May", prompt: 2.4, completion: 0.9, flagged: 1.8 },
    { label: "Jun", prompt: 3.6, completion: 1.3, flagged: 2.2 },
    { label: "Jul", prompt: 5.4, completion: 1.9, flagged: 3.8 },
    { label: "Aug", prompt: 6.4, completion: 2.3, flagged: 4.6 },
    { label: "Sep", prompt: 5.0, completion: 1.8, flagged: 3.1 },
    { label: "Oct", prompt: 3.4, completion: 1.2, flagged: 1.6 },
  ],

  harness: { passed: 4106, flagged: 391, pending: 330 },

  categories: [
    {
      category: "technical",
      label: "Technical & API",
      tickets: 2314,
      share: 0.48,
      avg_confidence: 0.93,
      spark: [38, 44, 41, 52, 49, 58, 61],
    },
    {
      category: "billing",
      label: "Billing & Account",
      tickets: 1545,
      share: 0.32,
      avg_confidence: 0.9,
      spark: [26, 31, 29, 34, 30, 36, 39],
    },
    {
      category: "policy",
      label: "Policy & SLA",
      tickets: 968,
      share: 0.2,
      avg_confidence: 0.88,
      spark: [18, 16, 21, 19, 24, 22, 26],
    },
  ],

  audit: [
    {
      id: "al-01",
      ticket_ref: "8F14E45F",
      agent_name: "AgentHarness",
      action_taken: "flagged_for_review",
      reasoning_log:
        "Confidence 0.81 below 0.85 threshold; ERR_502_AUTH not asserted in retrieved chunks.",
      confidence: 0.81,
      level: "warning",
      age_seconds: 12,
    },
    {
      id: "al-02",
      ticket_ref: "C9F0F895",
      agent_name: "AccountSpecialistAgent",
      action_taken: "draft_generated",
      reasoning_log:
        "Cited Billing Manual v1.0 p.47 for duplicate-charge refund window.",
      confidence: 0.94,
      level: "info",
      age_seconds: 48,
    },
    {
      id: "al-03",
      ticket_ref: "45C48CCE",
      agent_name: "RouterAgent",
      action_taken: "classified",
      reasoning_log: "Intent matched policy — SLA Section 4.2 referenced in body.",
      confidence: 0.97,
      level: "info",
      age_seconds: 95,
    },
    {
      id: "al-04",
      ticket_ref: "D3D94468",
      agent_name: "AgentHarness",
      action_taken: "webhook_escalation",
      reasoning_log:
        "Outbound alert dispatched to senior manager after second harness failure.",
      confidence: 0.63,
      level: "error",
      age_seconds: 140,
    },
    {
      id: "al-05",
      ticket_ref: "AAB32389",
      agent_name: "SpecialistAgent",
      action_taken: "hybrid_search",
      reasoning_log:
        "match_knowledge_hybrid returned 4 chunks; top RRF 0.0324 on Technical Manual v1.0.",
      confidence: null,
      level: "info",
      age_seconds: 186,
    },
    {
      id: "al-06",
      ticket_ref: "6512BD43",
      agent_name: "AnamnesisRetriever",
      action_taken: "memory_hit",
      reasoning_log:
        "Past approved reply reused at 0.94 cosine similarity; retrieval bypassed.",
      confidence: 0.94,
      level: "info",
      age_seconds: 232,
    },
    {
      id: "al-07",
      ticket_ref: "70EFDF2E",
      agent_name: "PolicySupportAgent",
      action_taken: "draft_generated",
      reasoning_log: "Extracted governance clause from Policy Manual v1.0 p.112.",
      confidence: 0.91,
      level: "info",
      age_seconds: 301,
    },
    {
      id: "al-08",
      ticket_ref: "9BF31C7F",
      agent_name: "RouterAgent",
      action_taken: "classification_retry",
      reasoning_log:
        "First Groq response was not valid JSON; retried once and succeeded.",
      confidence: 0.86,
      level: "warning",
      age_seconds: 377,
    },
  ],
};

/** Rotating pool the live feed draws from. Deterministic order, no randomness. */
export const AUDIT_STREAM: Omit<AuditLog, "id" | "age_seconds">[] = [
  {
    ticket_ref: "C20AD4D7",
    agent_name: "RouterAgent",
    action_taken: "classified",
    reasoning_log: "Data-residency enquiry routed to policy specialist.",
    confidence: 0.95,
    level: "info",
  },
  {
    ticket_ref: "B81FA1C2",
    agent_name: "SpecialistAgent",
    action_taken: "draft_generated",
    reasoning_log: "Cited Technical Manual v1.0 p.63 for webhook HMAC guidance.",
    confidence: 0.92,
    level: "info",
  },
  {
    ticket_ref: "4E9A77D0",
    agent_name: "AgentHarness",
    action_taken: "flagged_for_review",
    reasoning_log: "Citation set empty after dedupe; blocking automated display.",
    confidence: 0.58,
    level: "warning",
  },
  {
    ticket_ref: "17C3B9E4",
    agent_name: "AccountSpecialistAgent",
    action_taken: "draft_generated",
    reasoning_log: "Refund within policy window; no manager approval required.",
    confidence: 0.96,
    level: "info",
  },
  {
    ticket_ref: "A02D5F31",
    agent_name: "AnamnesisRetriever",
    action_taken: "memory_miss",
    reasoning_log: "No past ticket above 0.90 cosine; falling through to retrieval.",
    confidence: null,
    level: "info",
  },
  {
    ticket_ref: "5D7E0C88",
    agent_name: "AgentHarness",
    action_taken: "passed",
    reasoning_log: "All claims mapped to valid chunk_ids; SKU-9921 asserted.",
    confidence: 0.98,
    level: "info",
  },
];

export function totalTokens(d: ObservabilityData) {
  return d.totals.prompt_tokens + d.totals.completion_tokens;
}

export function resolutionRatio(d: ObservabilityData) {
  return d.totals.resolved / d.totals.email_volume;
}

export function compact(n: number) {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(n >= 10_000 ? 0 : 1) + "K";
  return String(Math.round(n));
}
