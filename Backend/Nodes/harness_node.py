from Backend.Harness.harness_agent import AgentHarness
from Backend.logging_config import logger

def _accumulate(state: dict, agent: str, result: dict) -> dict:
    """Fold one agent's token usage and latency into the running totals.

    LangGraph channels are last-value-wins, so each node reads the current
    total from state and writes the new one.
    """
    u = result.get("usage") or {"input": 0, "output": 0, "total": 0}
    ms = int(result.get("latency_ms") or 0)
    logs = list(state.get("agent_execution_logs") or [])
    logs.append(
        f"{agent}|{u.get('input',0)}|{u.get('output',0)}|{ms}"
    )
    return {
        "total_tokens_burned": int(state.get("total_tokens_burned") or 0) + int(u.get("total", 0)),
        "prompt_tokens_burned": int(state.get("prompt_tokens_burned") or 0) + int(u.get("input", 0)),
        "completion_tokens_burned": int(state.get("completion_tokens_burned") or 0) + int(u.get("output", 0)),
        "execution_latency_seconds": round(
            float(state.get("execution_latency_seconds") or 0) + ms / 1000, 3
        ),
        "agent_execution_logs": logs,
    }

harness_agent_instance = AgentHarness()

def harness_node(state: dict) -> dict:
    logger.info("Harness Node executing agent-aware security audit")
    assigned_category = state.get("assigned_category", "technical")
    email_body = state.get("email_body", "")
    ai_draft = state.get("ai_suggested_reply", "")
    confidence_score = state.get("confidence_score", 0.85)
    citations = state.get("citation_sources", [])

    result = harness_agent_instance.audit_draft(
        assigned_category=assigned_category,
        email_body=email_body,
        ai_draft=ai_draft,
        confidence_score=confidence_score,
        citations=citations
    )

    harness_status = result["harness_status"]
    ticket_status = "approved" if harness_status == "passed" else "escalated"

    return {
        "harness_status": harness_status,
        "harness_rejection_reason": result["harness_rejection_reason"],
        # The human has not reviewed anything yet; the harness only decides
        # whether the draft may be shown for review.
        "is_human_approved": False,
        "ticket_status": ticket_status,
        **_accumulate(state, "AgentHarness", result),
    }