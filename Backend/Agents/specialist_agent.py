from Backend.LLM_Provider.llm import drafting_llm, to_text, strip_code_fence, usage_of
from Backend.Reitrivers.match_knowledge_hybrid import hybrid_search
from Backend.Agents.prompt_rules import DRAFT_OUTPUT_RULES, fallback_reply
from Backend.config import config
from Backend.logging_config import logger
from langchain_core.messages import SystemMessage, HumanMessage
import json
import time

class SpecialistAgent:
    def __init__(self):
        self.llm = drafting_llm()

    def generate_draft(self, category: str, email_subject: str, email_body: str) -> dict:
        logger.info("Fetching hybrid search results", extra={"category": category})

        retrieved_chunks = hybrid_search(query_text=email_body, category=category)

        context_text = ""
        citations = []
        for idx, chunk in enumerate(retrieved_chunks):
            content = chunk.get("chunk_content", "")
            source = chunk.get("citation_source", "Unknown Manual")
            context_text += f"\n--- Source [{idx+1}]: {source} ---\n{content}\n"
            if source not in citations:
                citations.append(source)

        if not context_text:
            context_text = "No direct compliance manual chunks found. Use standard corporate protocol."
            citations.append("General Support Guidelines")

        logger.info("Generating response draft using LLM")

        system_prompt = f"""
        You are an expert Enterprise Support Specialist for Devoxi AG-UI.
        Your task is to write a polite, accurate, and professional response to a customer support ticket.
        You MUST base your response strictly on the provided compliance manual context below. Include relevant error codes or steps if mentioned in the context.

        Provide your output in strict JSON format with these exact keys:
        - "suggested_draft": The complete professional email reply addressed to the client.
        - "confidence_score": A floating-point number between 0.00 and 1.00 indicating how confident you are in the answer based on the retrieved context.

        {DRAFT_OUTPUT_RULES}

        --- RETRIEVED COMPLIANCE CONTEXT ---
        {context_text}
        ------------------------------------
        """

        user_prompt = f"Client Subject: {email_subject}\n\nClient Message:\n{email_body}"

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
            
            suggested_draft = parsed_data.get("suggested_draft") or fallback_reply("technical")
            confidence_score = float(parsed_data.get("confidence_score", 0.85))

            logger.info("Draft generated successfully", extra={"confidence": confidence_score})

            return {
                "retrieved_knowledge_chunks": retrieved_chunks,
                "ai_suggested_reply": suggested_draft,
                "citation_sources": citations,
                "confidence_score": confidence_score,
                "usage": usage,
                "latency_ms": latency_ms,
            }

        except Exception as e:
            logger.error("SpecialistAgent Error", extra={"error": str(e)})
            return {
                "retrieved_knowledge_chunks": retrieved_chunks,
                "ai_suggested_reply": fallback_reply("technical"),
                "citation_sources": citations,
                "confidence_score": 0.50,
                "usage": {"input": 0, "output": 0, "total": 0},
                "latency_ms": 0,
            }