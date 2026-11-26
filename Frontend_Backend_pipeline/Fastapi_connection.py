"""Devoxa Enterprise Support Copilot — FastAPI service.

Implements the endpoints in Devoxy_Frontend_Technical_Detail's.docx §3 plus the
inbound webhook from Devoxa_Technichal_setup.docx Phase X:

    POST /api/incoming-ticket          ingest an email, queue it, return 200 fast
    GET  /api/tickets/queue            Tab A live queue
    POST /api/tickets/{id}/execute     run the LangGraph pipeline
    GET  /api/tickets/{id}/draft       Tab B draft, citations, reasoning
    POST /api/tickets/{id}/approve     approve + outbound Zapier webhook
    GET  /api/analytics/tokens-and-health   Page 3 observability
    GET  /api/health                   readiness

Run:  python -m uvicorn Frontend_Backend_pipeline.Fastapi_connection:app --reload --port 8000
      (from the project root)
"""

from __future__ import annotations

import time
from datetime import datetime, timedelta, timezone
from typing import Any, Literal, Optional

import httpx
from fastapi import BackgroundTasks, FastAPI, Header, Query
from starlette.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from Backend.config import config
from Backend.logging_config import logger
from Backend.LLM_Provider.llm import provider_status
from Frontend_Backend_pipeline.Error_handeling import (
    DevoxaError,
    NotFoundError,
    UnauthorizedError,
    ValidationError,
    db_call,
    get_ticket,
    health,
    latest_draft,
    parse_metering,
    save_draft,
    set_ticket_status,
    supabase,
    write_audit,
    write_metering,
)

app = FastAPI(
    title="Devoxa Enterprise Support Copilot API",
    description="Hybrid RAG + LangGraph agent pipeline with human-in-the-loop review.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VALID_PRIORITY = {"low", "medium", "high", "urgent"}


@app.on_event("startup")
async def _warm_up() -> None:
    """Load the embedding model and compile the graph before serving traffic.

    Both happen lazily on first use, which made the first request cost ~100s
    (measured) against Zapier's ~30s webhook timeout. Paying it at boot means
    the first real ticket is as fast as the rest.
    """

    def _warm() -> str:
        from Backend.Workflow.graph import copilot_app  # noqa: F401  (compiles the graph)
        from Backend.Reitrivers.match_knowledge_hybrid import embeddings_model

        embeddings_model.embed_query("warmup")
        return "ok"

    try:
        t0 = time.perf_counter()
        await run_in_threadpool(_warm)
        logger.info("Warm-up complete", extra={"seconds": round(time.perf_counter() - t0, 2)})
    except Exception as e:  # noqa: BLE001 - never block startup
        logger.error("Warm-up failed", extra={"error": str(e)[:200]})


# ----------------------------------------------------------------- models --

class IncomingEmail(BaseModel):
    client_email: str
    subject: Optional[str] = "No Subject"
    body_content: str
    priority: Optional[str] = "medium"


class ZapierIncomingEmail(BaseModel):
    """Payload shape sent by the Zapier "Webhooks by Zapier" node."""

    customer_email: str
    email_subject: Optional[str] = ""
    email_body: str


class ApprovePayload(BaseModel):
    final_reply: Optional[str] = Field(
        default=None, description="Agent-edited text; falls back to the AI draft."
    )
    reviewed_by_agent_id: Optional[str] = None
    escalate: bool = False


# ------------------------------------------------------------- exceptions --

@app.exception_handler(DevoxaError)
async def devoxa_error_handler(_request, exc: DevoxaError):
    from fastapi.responses import JSONResponse

    # NB: `message` is a reserved LogRecord attribute — passing it in `extra`
    # raises KeyError inside logging, which turned every handled DevoxaError
    # into a 500. Use a non-reserved key.
    logger.warning("API error: %s", exc.message, extra={"error_code": exc.code})
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": exc.code, "message": exc.message, "detail": exc.detail},
    )


# ---------------------------------------------------------------- health ---

@app.get("/api/health", summary="Readiness of Supabase and the LLM providers")
def api_health():
    return {
        "status": "ok",
        "providers": provider_status(),
        # Safety-critical under the Zapier auto-send flow — surfaced so the
        # value actually in force can be checked without reading the process env.
        "harness_confidence_threshold": config.HARNESS_CONFIDENCE_THRESHOLD,
        "webhook_secret_set": bool(config.WEBHOOK_SECRET),
        "zapier_webhook_configured": bool(config.ZAPIER_WEBHOOK_URL),
        **health(),
    }


# --------------------------------------------------------------- ingest ----

def _run_pipeline(ticket_id: str) -> dict:
    """Execute the LangGraph state machine for one ticket and persist results."""
    from Backend.Workflow.graph import copilot_app

    ticket = get_ticket(ticket_id)
    # Ingestion already queues a background run; a Tab B "execute" on top of it
    # would run the whole graph a second time against the same ticket.
    if ticket.get("status") == "processing":
        logger.info("Pipeline already in flight — skipping duplicate run",
                    extra={"ticket_id": ticket_id})
        return {"ticket_id": ticket_id, "status": "processing", "already_running": True}

    started = time.perf_counter()
    set_ticket_status(ticket_id, "processing")
    write_audit(ticket_id, "Pipeline", "execution_started", f"Priority {ticket.get('priority')}")

    state = {
        "ticket_id": ticket_id,
        "client_email": ticket.get("client_email", ""),
        "email_subject": ticket.get("subject") or "",
        "email_body": ticket.get("body_content") or "",
        "ticket_priority": ticket.get("priority") or "medium",
        "ticket_status": "processing",
    }

    try:
        result = copilot_app.invoke(state)
    except Exception as e:  # noqa: BLE001
        logger.error("Pipeline failed", extra={"ticket_id": ticket_id, "error": str(e)[:300]})
        set_ticket_status(ticket_id, "escalated")
        write_audit(ticket_id, "Pipeline", "execution_failed", str(e)[:1000])
        raise

    latency = time.perf_counter() - started
    category = result.get("assigned_category")
    harness_status = result.get("harness_status", "flagged_for_review")
    confidence = float(result.get("confidence_score", 0) or 0)
    citations = result.get("citation_sources", []) or []
    chunks = result.get("retrieved_knowledge_chunks", []) or []

    if result.get("router_reasoning"):
        write_audit(ticket_id, "RouterAgent", f"classified:{category}", result["router_reasoning"])
    if chunks:
        write_audit(
            ticket_id,
            "HybridRetriever",
            "hybrid_search",
            f"{len(chunks)} chunks fused by RRF; top source "
            f"{chunks[0].get('citation_source', 'unknown')}",
        )
    write_audit(
        ticket_id,
        "AgentHarness",
        harness_status,
        result.get("harness_rejection_reason") or f"Confidence {confidence:.2f}",
    )

    citations_json = [
        {
            "chunk_id": c.get("id"),
            "citation_source": c.get("citation_source"),
            "rrf_score": c.get("rrf_score"),
            "excerpt": (c.get("chunk_content") or "")[:600],
        }
        for c in chunks
    ] or [{"citation_source": s} for s in citations]

    save_draft(
        ticket_id,
        result.get("ai_suggested_reply", ""),
        citations_json,
        confidence,
        harness_status,
    )

    metering = {
        "prompt_tokens": int(result.get("prompt_tokens_burned") or 0),
        "completion_tokens": int(result.get("completion_tokens_burned") or 0),
        "total_tokens": int(result.get("total_tokens_burned") or 0),
        # Wall-clock for the whole run, not just the sum of LLM calls.
        "latency_seconds": round(latency, 3),
        "llm_seconds": float(result.get("execution_latency_seconds") or 0),
        # "Agent|in|out|ms" per step, for the Tab B runner.
        "steps": result.get("agent_execution_logs") or [],
        "category": category,
    }
    write_metering(ticket_id, metering)

    final_status = "draft_ready" if harness_status == "passed" else "escalated"
    set_ticket_status(ticket_id, final_status, category)

    if harness_status != "passed" and config.MANAGER_WEBHOOK_URL:
        _fire_webhook(
            config.MANAGER_WEBHOOK_URL,
            {"event": "harness_escalation", "ticket_id": ticket_id,
             "confidence": confidence, "reason": result.get("harness_rejection_reason")},
            ticket_id,
            "manager_escalation",
        )

    return {
        "ticket_id": ticket_id,
        "assigned_category": category,
        "router_reasoning": result.get("router_reasoning"),
        "confidence_score": confidence,
        "harness_status": harness_status,
        "harness_rejection_reason": result.get("harness_rejection_reason"),
        "citations": citations_json,
        "suggested_draft": result.get("ai_suggested_reply", ""),
        "anamnesis_matched": bool(result.get("anamnesis_matched")),
        "latency_seconds": round(latency, 2),
        "status": final_status,
        "metering": metering,
    }


def _safe_pipeline(ticket_id: str) -> None:
    try:
        _run_pipeline(ticket_id)
    except Exception:  # noqa: BLE001 - background task must not crash the server
        logger.exception("Background pipeline run failed")


@app.post("/api/incoming-ticket", summary="Inbound client email (webhook or Swagger)")
def incoming_ticket(ticket: IncomingEmail, background_tasks: BackgroundTasks):
    priority = (ticket.priority or "medium").lower()
    if priority not in VALID_PRIORITY:
        raise ValidationError(f"priority must be one of {sorted(VALID_PRIORITY)}")
    if not ticket.body_content.strip():
        raise ValidationError("body_content cannot be empty")

    res = db_call(
        "tickets.insert",
        lambda: supabase().table("tickets").insert({
            "client_email": ticket.client_email,
            "subject": ticket.subject or "No Subject",
            "body_content": ticket.body_content,
            "priority": priority,
            "status": "pending",
        }).execute(),
    )
    row = (getattr(res, "data", None) or [{}])[0]
    ticket_id = row.get("id")
    write_audit(ticket_id, "Ingestion", "ticket_received", f"From {ticket.client_email}")

    # Returns immediately; the graph runs in the background (spec Phase 7).
    background_tasks.add_task(_safe_pipeline, ticket_id)

    return {"status": "success", "message": "Ticket ingested and queued", "ticket_id": ticket_id, "ticket": row}


# ---------------------------------------------------------------- queue ----

@app.get("/api/tickets/queue", summary="Tab A — live queue")
def tickets_queue(
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
):
    def q():
        sel = supabase().table("tickets").select("*").order("received_at", desc=True).limit(limit)
        if status and status != "all":
            sel = sel.eq("status", status)
        return sel.execute()

    res = db_call("tickets.queue", q)
    rows = getattr(res, "data", None) or []
    counts: dict[str, int] = {}
    for r in rows:
        counts[r.get("status", "pending")] = counts.get(r.get("status", "pending"), 0) + 1
    return {"tickets": rows, "counts": counts, "total": len(rows)}


# -------------------------------------------------------------- execute ----

@app.post("/api/tickets/{ticket_id}/execute", summary="Tab B — run the agent pipeline")
def execute_ticket(ticket_id: str):
    return _run_pipeline(ticket_id)


# ---------------------------------------------------------------- draft ----

@app.get("/api/tickets/{ticket_id}/draft", summary="Tab B — draft, citations, audit trail")
def ticket_draft(ticket_id: str):
    ticket = get_ticket(ticket_id)
    draft = latest_draft(ticket_id)

    res = db_call(
        "audit_logs.for_ticket",
        lambda: supabase().table("audit_logs").select("*").eq("ticket_id", ticket_id)
        .order("created_at", desc=False).execute(),
        required=False,
        default=None,
    )
    logs = getattr(res, "data", None) or []

    metering = parse_metering(logs).get("per_ticket", {}).get(ticket_id)

    return {
        "ticket": ticket,
        "draft": draft,
        # The metering row is an internal system event, not an agent action.
        "audit_logs": [l for l in logs if l.get("agent_name") != "Metering"],
        "metering": metering,
        "has_draft": draft is not None,
    }


# -------------------------------------------------------------- approve ----

def _fire_webhook(url: str, payload: dict, ticket_id: str, label: str) -> bool:
    if not url:
        logger.info("Webhook skipped — no URL configured", extra={"label": label})
        write_audit(ticket_id, "Webhook", f"{label}_skipped", "No webhook URL configured")
        return False
    try:
        r = httpx.post(url, json=payload, timeout=15)
        ok = 200 <= r.status_code < 300
        write_audit(ticket_id, "Webhook", f"{label}_{'sent' if ok else 'failed'}", f"HTTP {r.status_code}")
        return ok
    except Exception as e:  # noqa: BLE001
        logger.error("Webhook failed", extra={"label": label, "error": str(e)[:200]})
        write_audit(ticket_id, "Webhook", f"{label}_failed", str(e)[:500])
        return False


@app.post("/api/tickets/{ticket_id}/approve", summary="Approve & send via Zapier, or escalate")
def approve_ticket(ticket_id: str, payload: ApprovePayload):
    ticket = get_ticket(ticket_id)
    draft = latest_draft(ticket_id)

    if payload.escalate:
        set_ticket_status(ticket_id, "escalated")
        write_audit(ticket_id, "HumanAgent", "escalated", "Escalated by reviewing agent")
        return {"status": "escalated", "ticket_id": ticket_id, "sent": False}

    final_text = (payload.final_reply or (draft or {}).get("suggested_draft") or "").strip()
    if not final_text:
        raise ValidationError("No draft available to send; run execute first")

    sent = _fire_webhook(
        config.ZAPIER_WEBHOOK_URL,
        {
            "event": "approved_reply",
            "ticket_id": ticket_id,
            "to": ticket.get("client_email"),
            "subject": f"Re: {ticket.get('subject') or ''}".strip(),
            "body": final_text,
        },
        ticket_id,
        "zapier_outbound",
    )

    if draft:
        db_call(
            "draft_replies.final",
            lambda: supabase().table("draft_replies").update({
                "final_sent_reply": final_text,
                "reviewed_by_agent_id": payload.reviewed_by_agent_id,
            }).eq("id", draft["id"]).execute(),
            required=False,
        )

    set_ticket_status(ticket_id, "approved")
    write_audit(ticket_id, "HumanAgent", "approved", f"Reply {'dispatched' if sent else 'stored (webhook unavailable)'}")

    return {
        "status": "approved",
        "ticket_id": ticket_id,
        "sent": sent,
        "webhook_configured": bool(config.ZAPIER_WEBHOOK_URL),
    }


# ------------------------------------------------------------ analytics ----

@app.get("/api/analytics/tokens-and-health", summary="Page 3 — observability")
def analytics():
    sb = supabase()

    tickets = (getattr(db_call("an.tickets", lambda: sb.table("tickets").select("*").execute()), "data", None) or [])
    drafts = (getattr(db_call("an.drafts", lambda: sb.table("draft_replies").select("*").execute()), "data", None) or [])
    logs = (getattr(db_call("an.logs", lambda: sb.table("audit_logs").select("*")
                            .order("created_at", desc=True).limit(400).execute()), "data", None) or [])
    metering = parse_metering(logs)

    by_status: dict[str, int] = {}
    by_category: dict[str, int] = {}
    for t in tickets:
        by_status[t.get("status", "pending")] = by_status.get(t.get("status", "pending"), 0) + 1
        cat = t.get("assigned_agent_category")
        if cat:
            by_category[cat] = by_category.get(cat, 0) + 1

    passed = sum(1 for d in drafts if d.get("harness_status") == "passed")
    flagged = sum(1 for d in drafts if d.get("harness_status") == "flagged_for_review")
    confidences = [float(d.get("confidence_score") or 0) for d in drafts]

    # Daily execution breakdown for the last 7 days.
    today = datetime.now(timezone.utc).date()
    buckets = {(today - timedelta(days=i)).isoformat(): {"approved": 0, "escalated": 0, "pending": 0}
               for i in range(6, -1, -1)}
    for t in tickets:
        raw = (t.get("received_at") or "")[:10]
        if raw in buckets:
            st = t.get("status")
            key = "approved" if st == "approved" else "escalated" if st == "escalated" else "pending"
            buckets[raw][key] += 1

    execution = [
        {"label": datetime.fromisoformat(d).strftime("%a"), "date": d, **v}
        for d, v in buckets.items()
    ]

    return {
        "totals": {
            "email_volume": len(tickets),
            "resolved": by_status.get("approved", 0),
            "escalated": by_status.get("escalated", 0),
            "pending": by_status.get("pending", 0) + by_status.get("processing", 0),
            "draft_ready": by_status.get("draft_ready", 0),
            "prompt_tokens": metering["prompt_tokens"] or None,
            "completion_tokens": metering["completion_tokens"] or None,
            "total_tokens": metering["total_tokens"] or None,
            "metered_runs": metering["metered_runs"],
            "avg_confidence": round(sum(confidences) / len(confidences), 3) if confidences else None,
            "avg_latency_seconds": metering["avg_latency_seconds"],
        },
        "harness": {"passed": passed, "flagged": flagged, "pending": max(0, len(tickets) - len(drafts))},
        "by_status": by_status,
        "by_category": by_category,
        "execution": execution,
        "audit": [l for l in logs if l.get("agent_name") != "Metering"][:40],
    }


# ------------------------------------------------- Zapier v1 webhook ------

@app.post(
    "/api/v1/webhook/incoming-ticket",
    summary="Zapier inbound email — runs the pipeline and returns a send/hold decision",
)
async def handle_zapier_webhook(
    payload: ZapierIncomingEmail,
    x_webhook_secret: Optional[str] = Header(default=None, alias="X-Webhook-Secret"),
):
    """Synchronous decision endpoint for the 4-node Zapier workflow.

    Unlike POST /api/incoming-ticket (which returns 200 immediately and runs the
    graph in the background), Zapier needs the verdict *in the response* so its
    Filter node can decide whether the Gmail node fires. So this one waits for
    the pipeline.

    Response contract consumed by Zapier:
        status           auto_resolved | flagged_for_review
        send_auto_reply  boolean the Filter node branches on
        customer_email   echoed back for the Gmail "To" field
        reply_body       the cited draft, empty when held for review
    """
    # This endpoint is meant to be reachable from the public internet through a
    # tunnel, so it is the one place that gets a shared secret. Unset = open.
    if config.WEBHOOK_SECRET:
        if not x_webhook_secret or x_webhook_secret != config.WEBHOOK_SECRET:
            logger.warning("Rejected webhook call with a bad or missing secret")
            raise UnauthorizedError("Invalid or missing X-Webhook-Secret header")

    if not (payload.email_body or "").strip():
        raise ValidationError("email_body cannot be empty")

    res = db_call(
        "tickets.insert.zapier",
        lambda: supabase().table("tickets").insert({
            "client_email": payload.customer_email,
            "subject": payload.email_subject or "No Subject",
            "body_content": payload.email_body,
            "priority": "medium",
            "status": "pending",
        }).execute(),
    )
    row = (getattr(res, "data", None) or [{}])[0]
    ticket_id = row.get("id")
    write_audit(ticket_id, "Ingestion", "zapier_inbound", f"From {payload.customer_email}")

    # _run_pipeline is blocking (LLM + Supabase calls), so keep the event loop free.
    try:
        result = await run_in_threadpool(_run_pipeline, ticket_id)
    except Exception as e:  # noqa: BLE001
        logger.error("Zapier pipeline run failed", extra={"error": str(e)[:300]})
        # Fail closed: never tell Zapier to email a client off a failed run.
        return {
            "status": "flagged_for_review",
            "send_auto_reply": False,
            "customer_email": payload.customer_email,
            "reply_body": "",
            "ticket_id": ticket_id,
            "reason": "pipeline_error",
        }

    passed = result.get("harness_status") == "passed"
    draft = (result.get("suggested_draft") or "").strip()
    send = bool(passed and draft)

    if send:
        # The reply leaves without a human in the loop, which the compliance
        # spec otherwise requires — record that explicitly in the audit trail.
        set_ticket_status(ticket_id, "approved")
        write_audit(
            ticket_id,
            "ZapierAutomation",
            "auto_reply_authorised",
            f"Harness passed at {result.get('confidence_score')}; dispatched without human review",
        )
    else:
        set_ticket_status(ticket_id, "escalated")
        write_audit(
            ticket_id,
            "ZapierAutomation",
            "held_for_review",
            result.get("harness_rejection_reason") or "Harness did not pass",
        )

    return {
        "status": "auto_resolved" if send else "flagged_for_review",
        "send_auto_reply": send,
        "customer_email": payload.customer_email,
        "reply_body": draft if send else "",
        # Extras Zapier can ignore but are useful when testing the step.
        "ticket_id": ticket_id,
        "confidence_score": result.get("confidence_score"),
        "category": result.get("assigned_category"),
        "citations": [c.get("citation_source") for c in (result.get("citations") or [])],
    }
