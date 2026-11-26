from Backend.Reitrivers.anamnesis_retriever import lookup_anamnesis
from Backend.config import config
from Backend.logging_config import logger

def anamnesis_node(state: dict) -> dict:
    logger.info("Anamnesis Node checking historical ticket memory")
    email_body = state.get("email_body", "")
    
    result = lookup_anamnesis(query_text=email_body)

    if result.get("matched", False):
        return {
            "anamnesis_matched": True,
            "ai_suggested_reply": result["ai_suggested_reply"],
            "citation_sources": result["citation_sources"],
            "confidence_score": result["confidence_score"],
            "ticket_status": "draft_ready"
        }
    else:
        return {
            "anamnesis_matched": False
        }