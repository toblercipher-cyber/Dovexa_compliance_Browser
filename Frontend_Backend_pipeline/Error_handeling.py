"""Shared error types, persistence helpers and audit logging for the API layer.

The LangGraph pipeline itself writes nothing to Supabase, so every durable
write for `tickets`, `draft_replies` and `audit_logs` happens here.
"""

from __future__ import annotations

import json
import time
from typing import Any, Optional

from fastapi import HTTPException
from supabase import Client, create_client

from Backend.config import config
from Backend.logging_config import logger


# ---------------------------------------------------------------- errors ---

class DevoxaError(Exception):
    """Base class for errors the API converts into a clean HTTP response."""

    status_code = 500
    code = "internal_error"

    def __init__(self, message: str, detail: Optional[Any] = None):
        super().__init__(message)
        self.message = message
        self.detail = detail

    def as_http(self) -> HTTPException:
        return HTTPException(
            status_code=self.status_code,
            detail={"code": self.code, "message": self.message, "detail": self.detail},
        )


class NotFoundError(DevoxaError):
    status_code = 404
    code = "not_found"


class UpstreamError(DevoxaError):
    """Supabase or an LLM provider failed."""

    status_code = 502
    code = "upstream_unavailable"


class ValidationError(DevoxaError):
    status_code = 422
    code = "invalid_request"


class UnauthorizedError(DevoxaError):
    status_code = 401
    code = "unauthorized"


# ------------------------------------------------------------- supabase ----

_client: Optional[Client] = None


def supabase() -> Client:
    """Lazily built service-role client. Raises UpstreamError if unusable."""
    global _client
    if _client is not None:
        return _client
    if not config.SUPABASE_URL or not config.SUPABASE_SERVICE_ROLE_KEY:
        raise UpstreamError("Supabase credentials are not configured")
    try:
        _client = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY)
    except Exception as e:  # noqa: BLE001
        raise UpstreamError("Could not initialise the Supabase client", str(e)) from e
    return _client


def db_call(label: str, fn, *, retries: int = 2, default=None, required: bool = True):
    """Run a Supabase call with small retries and uniform logging.

    `required=False` turns a failure into `default` instead of an exception —
    used for best-effort writes such as audit rows.
    """
    last = None
    for attempt in range(retries + 1):
        try:
            return fn()
        except Exception as e:  # noqa: BLE001
            last = e
            logger.warning(
                "Supabase call failed",
                extra={"label": label, "attempt": attempt + 1, "error": str(e)[:200]},
            )
            if attempt < retries:
                time.sleep(config.SUPABASE_RPC_RETRY_DELAY * (attempt + 1))
    if required:
        raise UpstreamError(f"Supabase call '{label}' failed", str(last)[:300])
    logger.error("Giving up on optional Supabase call", extra={"label": label})
    return default


# ----------------------------------------------------------- audit trail ---

def write_audit(
    ticket_id: Optional[str],
    agent_name: str,
    action_taken: str,
    reasoning_log: str = "",
) -> None:
    """Append one `audit_logs` row. Never raises — the trail must not break a run."""
    row = {
        "agent_name": agent_name,
        "action_taken": action_taken,
        "reasoning_log": (reasoning_log or "")[:4000],
    }
    if ticket_id:
        row["ticket_id"] = ticket_id
    db_call(
        "audit_logs.insert",
        lambda: supabase().table("audit_logs").insert(row).execute(),
        retries=0,
        required=False,
    )


def set_ticket_status(ticket_id: str, status: str, category: Optional[str] = None) -> None:
    payload: dict[str, Any] = {"status": status}
    if category:
        payload["assigned_agent_category"] = category
    db_call(
        "tickets.status",
        lambda: supabase().table("tickets").update(payload).eq("id", ticket_id).execute(),
        required=False,
    )


def get_ticket(ticket_id: str) -> dict:
    res = db_call(
        "tickets.get",
        lambda: supabase().table("tickets").select("*").eq("id", ticket_id).limit(1).execute(),
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise NotFoundError(f"Ticket {ticket_id} was not found")
    return rows[0]


def latest_draft(ticket_id: str) -> Optional[dict]:
    res = db_call(
        "draft_replies.latest",
        lambda: supabase()
        .table("draft_replies")
        .select("*")
        .eq("ticket_id", ticket_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute(),
        required=False,
        default=None,
    )
    rows = getattr(res, "data", None) or []
    return rows[0] if rows else None


def save_draft(
    ticket_id: str,
    suggested_draft: str,
    citations: list,
    confidence: float,
    harness_status: str,
) -> Optional[dict]:
    """Insert a `draft_replies` row. confidence_score is NUMERIC(3,2)."""
    row = {
        "ticket_id": ticket_id,
        "suggested_draft": suggested_draft or "",
        "citations_json": citations or [],
        "confidence_score": round(float(confidence or 0), 2),
        "harness_status": harness_status if harness_status in ("passed", "flagged_for_review") else "flagged_for_review",
    }
    res = db_call(
        "draft_replies.insert",
        lambda: supabase().table("draft_replies").insert(row).execute(),
    )
    rows = getattr(res, "data", None) or []
    return rows[0] if rows else None


def health() -> dict:
    """Cheap reachability check used by /api/health."""
    out: dict[str, Any] = {"supabase": False, "tables": {}}
    try:
        sb = supabase()
    except DevoxaError as e:
        out["error"] = e.message
        return out
    out["supabase"] = True
    for table in ("knowledge_chunks", "tickets", "draft_replies", "audit_logs", "anamnesis_memory"):
        try:
            r = sb.table(table).select("id", count="exact").limit(1).execute()
            out["tables"][table] = r.count
        except Exception as e:  # noqa: BLE001
            out["tables"][table] = f"error: {str(e)[:80]}"
    return out


# ------------------------------------------------------------- metering ----

METERING_AGENT = "Metering"
METERING_ACTION = "token_usage"


def write_metering(ticket_id: str, usage: dict) -> None:
    """Record one ticket's token + latency totals.

    `draft_replies` has no token columns and adding them needs DDL against the
    live database, so the figures go into `audit_logs` as a single structured
    row that analytics parses back out. To promote this to real columns later:

        ALTER TABLE draft_replies
          ADD COLUMN IF NOT EXISTS prompt_tokens integer,
          ADD COLUMN IF NOT EXISTS completion_tokens integer,
          ADD COLUMN IF NOT EXISTS latency_seconds numeric(8,3);
    """
    write_audit(ticket_id, METERING_AGENT, METERING_ACTION, json.dumps(usage, separators=(",", ":")))


def parse_metering(rows: list) -> dict:
    """Sum metering rows written by write_metering."""
    prompt = completion = 0
    latencies: list[float] = []
    per_ticket: dict[str, dict] = {}
    for r in rows or []:
        if r.get("agent_name") != METERING_AGENT or r.get("action_taken") != METERING_ACTION:
            continue
        try:
            u = json.loads(r.get("reasoning_log") or "{}")
        except (ValueError, TypeError):
            continue
        prompt += int(u.get("prompt_tokens") or 0)
        completion += int(u.get("completion_tokens") or 0)
        if u.get("latency_seconds"):
            latencies.append(float(u["latency_seconds"]))
        if r.get("ticket_id"):
            per_ticket[r["ticket_id"]] = u
    return {
        "prompt_tokens": prompt,
        "completion_tokens": completion,
        "total_tokens": prompt + completion,
        "avg_latency_seconds": round(sum(latencies) / len(latencies), 3) if latencies else None,
        "metered_runs": len(latencies),
        "per_ticket": per_ticket,
    }
