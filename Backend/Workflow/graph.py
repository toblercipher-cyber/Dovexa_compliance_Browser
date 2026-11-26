from langgraph.graph import StateGraph, END
from Backend.STATE.state import CopilotState
from Backend.Nodes.anamnesis_node import anamnesis_node
from Backend.Nodes.router_node import router_node
from Backend.Nodes.specialist_node import specialist_node
from Backend.Nodes.account_specialist_node import account_specialist_node
from Backend.Nodes.policy_node import policy_node
from Backend.Nodes.harness_node import harness_node
from Backend.logging_config import logger

def route_after_anamnesis(state: dict) -> str:
    if state.get("anamnesis_matched", False):
        logger.info("Anamnesis match found! Routing directly to Harness")
        return "harness"
    logger.info("No Anamnesis match. Routing to Router Node")
    return "router"

def route_by_category(state: dict) -> str:
    category = state.get("assigned_category", "technical")
    logger.info("Routing ticket to specialist", extra={"category": category})
    
    if category == "billing":
        return "billing_specialist"
    elif category == "policy":
        return "policy_specialist"
    else:
        return "technical_specialist"

def build_copilot_graph():
    # CopilotState (not a bare `dict`): LangGraph derives one channel per
    # annotated key from it, so each node's partial return merges into the
    # running state. With `dict` there is no schema, and invoke() returns
    # only the final node's writes.
    workflow = StateGraph(CopilotState)

    workflow.add_node("anamnesis", anamnesis_node)
    workflow.add_node("router", router_node)
    workflow.add_node("technical_specialist", specialist_node)
    workflow.add_node("billing_specialist", account_specialist_node)
    workflow.add_node("policy_specialist", policy_node)
    workflow.add_node("harness", harness_node)

    workflow.set_entry_point("anamnesis")

    workflow.add_conditional_edges(
        "anamnesis",
        route_after_anamnesis,
        {
            "harness": "harness",
            "router": "router"
        }
    )

    workflow.add_conditional_edges(
        "router",
        route_by_category,
        {
            "technical_specialist": "technical_specialist",
            "billing_specialist": "billing_specialist",
            "policy_specialist": "policy_specialist"
        }
    )

    workflow.add_edge("technical_specialist", "harness")
    workflow.add_edge("billing_specialist", "harness")
    workflow.add_edge("policy_specialist", "harness")

    workflow.add_edge("harness", END)

    compiled_graph = workflow.compile()
    logger.info("NexusDesk Copilot LangGraph compiled successfully")
    return compiled_graph

copilot_app = build_copilot_graph()