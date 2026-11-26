import os
from supabase import create_client
from langchain_community.embeddings import HuggingFaceEmbeddings
from dotenv import load_dotenv
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from Backend.config import config
from Backend.logging_config import logger

load_dotenv()

SUPABASE_URL = config.SUPABASE_URL
SUPABASE_KEY = config.SUPABASE_SERVICE_ROLE_KEY
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

embeddings_model = HuggingFaceEmbeddings(model_name=config.EMBEDDING_MODEL_NAME)


@retry(
    stop=stop_after_attempt(config.SUPABASE_RPC_MAX_RETRIES),
    wait=wait_exponential(multiplier=config.SUPABASE_RPC_RETRY_DELAY, min=1, max=10),
    retry=retry_if_exception_type(Exception),
    reraise=True
)
def _call_anamnesis_rpc(query_embedding: list, match_threshold: float, match_count: int):
    return supabase.rpc(
        "match_anamnesis_tickets",
        {
            "query_embedding": query_embedding,
            "match_threshold": match_threshold,
            "match_count": match_count
        }
    ).execute()


# The match_anamnesis_tickets RPC is absent from the documented SQL. Once a
# PGRST202 ("function not found") comes back, stop retrying it: three retries
# with backoff plus an embedding call cost ~4s on every single ticket.
_RPC_AVAILABLE = {"ok": True}


def lookup_anamnesis(query_text: str, similarity_threshold: float = None, match_count: int = None) -> dict:
    if not _RPC_AVAILABLE["ok"]:
        return {"matched": False, "skipped": "match_anamnesis_tickets RPC not deployed"}
    if similarity_threshold is None:
        similarity_threshold = config.ANAMNESIS_SIMILARITY_THRESHOLD
    if match_count is None:
        match_count = config.ANAMNESIS_MATCH_COUNT
    
    logger.info("Querying historical ticket memory", extra={"threshold": similarity_threshold})

    try:
        query_vector = embeddings_model.embed_query(query_text)
        response = _call_anamnesis_rpc(query_vector, similarity_threshold, match_count)
        matches = response.data
        
        if matches and len(matches) > 0:
            best_match = matches[0]
            similarity = best_match.get("similarity", 0.0)

            if similarity >= similarity_threshold:
                logger.info("Anamnesis HIT! Found past resolved ticket", extra={"similarity": similarity})
                return {
                    "matched": True,
                    "similarity_score": similarity,
                    "ai_suggested_reply": best_match.get("approved_answer", ""),
                    "citation_sources": [best_match.get("source", "Anamnesis Historical Memory")],
                    "confidence_score": 0.99
                }

        logger.info("Anamnesis MISS - No exact historical match found")
        return {"matched": False}

    except Exception as e:
        msg = str(e)
        if "PGRST202" in msg or "Could not find the function" in msg:
            _RPC_AVAILABLE["ok"] = False
            logger.warning(
                "match_anamnesis_tickets RPC is not deployed - skipping Anamnesis for this process"
            )
        else:
            logger.error("Anamnesis Error", extra={"error": msg[:300]})
        return {"matched": False}