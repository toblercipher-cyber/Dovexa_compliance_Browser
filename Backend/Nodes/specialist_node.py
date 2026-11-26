from Backend.Agents.specialist_agent import SpecialistAgent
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

specialist_agent_instance = SpecialistAgent()

def specialist_node(state: dict) -> dict:
    logger.info("Specialist Node executing in LangGraph pipeline")
    category = state.get("assigned_category", "technical")
    email_subject = state.get("email_subject", "")
    email_body = state.get("email_body", "")

    result = specialist_agent_instance.generate_draft(category, email_subject, email_body)

    return {
        "retrieved_knowledge_chunks": result["retrieved_knowledge_chunks"],
        "ai_suggested_reply": result["ai_suggested_reply"],
        "citation_sources": result["citation_sources"],
        "confidence_score": result["confidence_score"],
        "ticket_status": "draft_ready",
        **_accumulate(state, "SpecialistAgent", result),
    }