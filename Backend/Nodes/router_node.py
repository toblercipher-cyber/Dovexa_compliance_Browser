from Backend.Agents.router_agent import RouterAgent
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

router_agent_instance = RouterAgent()

def router_node(state: dict) -> dict:
    logger.info("Router Node executing in LangGraph pipeline")
    email_subject = state.get("email_subject", "")
    email_body = state.get("email_body", "")

    result = router_agent_instance.classify_ticket(email_subject, email_body)

    return {
        "assigned_category": result["assigned_category"],
        "router_reasoning": result["router_reasoning"],
        "ticket_status": "processing",
        **_accumulate(state, "RouterAgent", result),
    }