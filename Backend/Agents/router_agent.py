from Backend.LLM_Provider.llm import routing_llm, to_text, strip_code_fence, usage_of
from Backend.logging_config import logger
from langchain_core.messages import SystemMessage, HumanMessage
import json
import time

class RouterAgent:
    def __init__(self):
        self.llm = routing_llm()

    def classify_ticket(self, email_subject: str, email_body: str) -> dict:
        logger.info("Analyzing ticket classification")

        system_prompt = """
        You are an AI Routing Agent for an enterprise support system (NexusDesk AG-UI).
        Your task is to classify incoming customer support tickets into EXACTLY one of three categories:
        1. 'technical' -> For server errors, API failures, code bugs, authentication issues (e.g., ERR_502, SKU errors).
        2. 'billing' -> For payment failures, subscriptions, invoices, refunds, credit card declines.
        3. 'policy' -> For SLA agreements, data privacy terms, company compliance, governance rules.

        You must respond in strict JSON format with two keys:
        - "category": choose from ["technical", "billing", "policy"]
        - "reasoning": a short explanation for the classification.
        """

        user_prompt = f"Subject: {email_subject}\n\nBody: {email_body}"

        try:
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt)
            ]
            if self.llm is None:
                raise RuntimeError("No LLM provider is configured")
            _t0 = time.perf_counter()
            response = self.llm.invoke(messages)
            latency_ms = int((time.perf_counter() - _t0) * 1000)
            usage = usage_of(response)
            response_text = strip_code_fence(to_text(response.content))

            parsed_data = json.loads(response_text)
            
            category = parsed_data.get("category", "technical")
            reasoning = parsed_data.get("reasoning", "Default classification applied.")

            logger.info("Ticket classified", extra={"category": category})
            return {
                "assigned_category": category,
                "router_reasoning": reasoning,
                "usage": usage,
                "latency_ms": latency_ms,
            }

        except Exception as e:
            logger.error("RouterAgent Error", extra={"error": str(e)})
            return {
                "assigned_category": "technical",
                "router_reasoning": f"Error in classification: {str(e)}",
                "usage": {"input": 0, "output": 0, "total": 0},
                "latency_ms": 0,
            }