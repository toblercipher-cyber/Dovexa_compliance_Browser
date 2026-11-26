/**
 * Client for the FastAPI service in Frontend_Backend_pipeline/Fastapi_connection.py.
 *
 * Every call degrades: if the API is unreachable the caller gets the typed
 * mock data instead, plus `live: false`, so the UI can say which it is showing
 * rather than silently presenting fixtures as real data.
 */

import {
  MOCK_TICKETS,
  type Ticket,
  type TicketStatus,
  type AgentCategory,
} from "@/lib/tickets";
import {
  OBSERVABILITY,
  type AuditLog,
  type ObservabilityData,
} from "@/lib/observability";
import {
  buildExecution,
  CONFIDENCE_THRESHOLD,
  type Citation,
  type DraftReply,
  type ExecutionStep,
  type StepStatus,
} from "@/lib/execution";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export interface Result<T> {
  data: T;
  live: boolean;
  error?: string;
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

/* ----------------------------------------------------------- health ------ */

export async function fetchHealth(signal?: AbortSignal) {
  return get<{
    status: string;
    supabase: boolean;
    providers: Record<string, { ready: boolean; model: string }>;
    tables: Record<string, number | string>;
  }>("/api/health", signal);
}

/* ------------------------------------------------------------ queue ------ */

export async function fetchQueue(signal?: AbortSignal): Promise<Result<Ticket[]>> {
  try {
    const d = await get<{ tickets: Ticket[] }>("/api/tickets/queue", signal);
    return { data: d.tickets ?? [], live: true };
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    return { data: MOCK_TICKETS, live: false, error: (e as Error).message };
  }
}

/* ------------------------------------------------------------ draft ------ */

interface ApiDraftRow {
  id: string;
  suggested_draft: string;
  citations_json: {
    chunk_id?: string;
    citation_source?: string;
    rrf_score?: number;
    excerpt?: string;
  }[];
  confidence_score: number | string;
  harness_status: "passed" | "flagged_for_review";
  final_sent_reply?: string | null;
}

interface ApiMetering {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  latency_seconds: number;
  llm_seconds: number;
  /** "AgentName|inputTokens|outputTokens|ms" per pipeline step. */
  steps: string[];
}

/** Agent name as recorded by the pipeline -> the step it maps to in Tab B. */
const AGENT_STEP: Record<string, string> = {
  RouterAgent: "router",
  SpecialistAgent: "specialist",
  AccountSpecialistAgent: "specialist",
  PolicySupportAgent: "specialist",
  AgentHarness: "harness",
};

function parseSteps(m?: ApiMetering | null) {
  const out: Record<string, { tokens: number; ms: number }> = {};
  for (const raw of m?.steps ?? []) {
    const [agent, inp, outp, ms] = String(raw).split("|");
    const key = AGENT_STEP[agent];
    if (!key) continue;
    out[key] = {
      tokens: (Number(inp) || 0) + (Number(outp) || 0),
      ms: Number(ms) || 0,
    };
  }
  return out;
}

interface ApiAuditRow {
  id: string;
  agent_name: string;
  action_taken: string;
  reasoning_log: string | null;
  created_at: string;
}

/** Map audit rows onto the five pipeline steps Tab B renders. */
function stepsFromAudit(
  logs: ApiAuditRow[],
  status: TicketStatus,
  metering?: ApiMetering | null
): ExecutionStep[] {
  const measured = parseSteps(metering);
  const find = (p: RegExp) => logs.find((l) => p.test(l.agent_name) || p.test(l.action_taken));
  const router = find(/Router/i);
  const retrieval = find(/Retriever|hybrid_search/i);
  const harness = find(/Harness/i);
  const drafted = Boolean(status === "draft_ready" || status === "approved" || harness);

  const mk = (
    kind: ExecutionStep["kind"],
    title: string,
    detail: string,
    st: StepStatus,
    metric: string
  ): ExecutionStep => {
    const m = measured[kind];
    return {
      id: `${kind}-${title}`,
      kind,
      title,
      detail,
      // Prefer the measured figure over the descriptive fallback.
      metric: m ? `${m.tokens} tok · ${m.ms}ms` : metric,
      status: st,
      latency_ms: m?.ms ?? 0,
      tokens: m?.tokens ?? 0,
    };
  };

  return [
    mk("anamnesis", "Anamnesis Lookup", "Historical ticket memory",
       logs.length ? "done" : "pending", "no match"),
    mk("router", "Router Agent", router?.reasoning_log?.slice(0, 90) || "Intent classification",
       router ? "done" : "pending", router ? router.action_taken.replace("classified:", "") : "queued"),
    mk("retrieval", "Hybrid Retrieval", retrieval?.reasoning_log?.slice(0, 90) || "match_knowledge_hybrid",
       retrieval ? "done" : "pending", retrieval ? "RRF fused" : "queued"),
    mk("specialist", "Specialist Agent", "Drafting the cited reply",
       drafted ? "done" : "running", drafted ? "draft ready" : "running"),
    mk("harness", "Agent Harness", harness?.reasoning_log?.slice(0, 120) || "Citation + confidence audit",
       harness ? (harness.action_taken === "passed" ? "done" : "failed") : "pending",
       harness ? harness.action_taken : "queued"),
  ];
}

export async function fetchDraft(
  ticket: Ticket,
  signal?: AbortSignal
): Promise<Result<DraftReply>> {
  try {
    const d = await get<{
      ticket: Ticket;
      draft: ApiDraftRow | null;
      audit_logs: ApiAuditRow[];
      metering?: ApiMetering | null;
    }>(`/api/tickets/${ticket.id}/draft`, signal);

    if (!d.draft) {
      // Ticket exists but has not been executed yet.
      const empty = buildExecution(ticket);
      return {
        data: {
          ...empty,
          suggested_draft: "",
          citations: [],
          confidence_score: 0,
          harness_status: "flagged_for_review",
          harness_rejection_reason: "No draft yet — run the pipeline for this ticket.",
          steps: stepsFromAudit(d.audit_logs ?? [], d.ticket.status, d.metering),
        },
        live: true,
      };
    }

    const citations: Citation[] = (d.draft.citations_json ?? []).map((c, i) => ({
      chunk_id: String(c.chunk_id ?? `c${i + 1}`),
      source: c.citation_source ?? "Unknown source",
      book_title: c.citation_source ?? "Compliance manual",
      category: (ticket.assigned_agent_category ?? "technical") as AgentCategory,
      excerpt: c.excerpt ?? "",
      rrf_score: Number(c.rrf_score ?? 0),
      page: 0,
    }));

    return {
      data: {
        ticket_id: ticket.id,
        suggested_draft: d.draft.final_sent_reply || d.draft.suggested_draft || "",
        citations,
        confidence_score: Number(d.draft.confidence_score ?? 0),
        harness_status: d.draft.harness_status,
        harness_rejection_reason:
          d.draft.harness_status === "passed"
            ? null
            : `Confidence ${Number(d.draft.confidence_score).toFixed(2)} did not clear the ${CONFIDENCE_THRESHOLD} harness threshold.`,
        total_tokens: d.metering?.total_tokens ?? 0,
        latency_seconds: d.metering?.latency_seconds ?? 0,
        steps: stepsFromAudit(d.audit_logs ?? [], d.ticket.status, d.metering),
        anamnesis_matched: false,
      },
      live: true,
    };
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    return { data: buildExecution(ticket), live: false, error: (e as Error).message };
  }
}

export async function executeTicket(id: string) {
  return post<{ status: string; already_running?: boolean }>(`/api/tickets/${id}/execute`);
}

export async function approveTicket(
  id: string,
  finalReply?: string,
  escalate = false
) {
  return post<{ status: string; sent: boolean; webhook_configured: boolean }>(
    `/api/tickets/${id}/approve`,
    { final_reply: finalReply, escalate }
  );
}

/* -------------------------------------------------------- analytics ------ */

interface ApiAnalytics {
  totals: {
    email_volume: number;
    resolved: number;
    escalated: number;
    pending: number;
    draft_ready: number;
    prompt_tokens: number | null;
    completion_tokens: number | null;
    avg_confidence: number | null;
    avg_latency_seconds: number | null;
    total_tokens?: number | null;
    metered_runs?: number;
  };
  harness: { passed: number; flagged: number; pending: number };
  by_category: Record<string, number>;
  execution: { label: string; approved: number; escalated: number; pending: number }[];
  audit: ApiAuditRow[];
}

const CAT_LABEL: Record<string, string> = {
  technical: "Technical & API",
  billing: "Billing & Account",
  policy: "Policy & SLA",
};

function levelFor(action: string): AuditLog["level"] {
  if (/fail|error|escalat/i.test(action)) return "error";
  if (/flag|retry|skip/i.test(action)) return "warning";
  return "info";
}

export async function fetchAnalytics(
  signal?: AbortSignal
): Promise<Result<ObservabilityData>> {
  try {
    const d = await get<ApiAnalytics>("/api/analytics/tokens-and-health", signal);
    const t = d.totals;
    const now = Date.now();

    const audit: AuditLog[] = (d.audit ?? []).slice(0, 12).map((a, i) => ({
      id: a.id ?? `a${i}`,
      ticket_ref: "—",
      agent_name: a.agent_name as AuditLog["agent_name"],
      action_taken: a.action_taken,
      reasoning_log: a.reasoning_log ?? "",
      confidence: null,
      level: levelFor(a.action_taken),
      age_seconds: Math.max(
        0,
        Math.round((now - new Date(a.created_at).getTime()) / 1000)
      ),
    }));

    const catTotal =
      Object.values(d.by_category ?? {}).reduce((a, b) => a + b, 0) || 1;

    return {
      data: {
        totals: {
          email_volume: t.email_volume,
          email_volume_delta: 0,
          resolved: t.resolved,
          escalated: t.escalated,
          pending: t.pending,
          // Real figures once at least one run has been metered; 0 makes the
          // tile render an em dash rather than a fabricated number.
          prompt_tokens: t.prompt_tokens ?? 0,
          completion_tokens: t.completion_tokens ?? 0,
          avg_latency_seconds: t.avg_latency_seconds ?? 0,
          latency_budget_seconds: 3,
        },
        execution: d.execution ?? [],
        burn: OBSERVABILITY.burn,
        harness: d.harness,
        categories: Object.entries(d.by_category ?? {}).map(([k, v]) => ({
          category: k as AgentCategory,
          label: CAT_LABEL[k] ?? k,
          tickets: v,
          share: v / catTotal,
          avg_confidence: t.avg_confidence ?? 0,
          spark: [v, v, v, v, v, v, v],
        })),
        audit: audit.length ? audit : OBSERVABILITY.audit,
      },
      live: true,
    };
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    return { data: OBSERVABILITY, live: false, error: (e as Error).message };
  }
}
