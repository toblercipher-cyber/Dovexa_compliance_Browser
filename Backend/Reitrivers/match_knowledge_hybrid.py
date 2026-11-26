import os
from dotenv import load_dotenv
from supabase import create_client, Client
from langchain_community.embeddings import HuggingFaceEmbeddings
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from Backend.config import config
from Backend.logging_config import logger

load_dotenv()

SUPABASE_URL = config.SUPABASE_URL
SUPABASE_KEY = config.SUPABASE_SERVICE_ROLE_KEY
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

logger.info("Initializing Hugging Face Embeddings for Hybrid Search...")
embeddings_model = HuggingFaceEmbeddings(
    model_name=config.EMBEDDING_MODEL_NAME
)


@retry(
    stop=stop_after_attempt(config.SUPABASE_RPC_MAX_RETRIES),
    wait=wait_exponential(multiplier=config.SUPABASE_RPC_RETRY_DELAY, min=1, max=10),
    retry=retry_if_exception_type(Exception),
    reraise=True
)
def _call_hybrid_search_rpc(query_text: str, query_embedding: list, category: str, match_count: int):
    return supabase.rpc(
        "match_knowledge_hybrid",
        {
            "query_text": query_text,
            "query_embedding": query_embedding,
            "target_category": category,
            "match_count": match_count
        }
    ).execute()


def hybrid_search(query_text: str, category: str, match_count: int = None) -> list:
    if match_count is None:
        match_count = config.HYBRID_SEARCH_MATCH_COUNT
    
    logger.info("Running Hybrid Search", extra={"query": query_text, "category": category, "match_count": match_count})

    try:
        query_embedding = embeddings_model.embed_query(query_text)
        response = _call_hybrid_search_rpc(query_text, query_embedding, category, match_count)
        matching_chunks = response.data
        logger.info("Hybrid search completed", extra={"results_count": len(matching_chunks)})
        return matching_chunks

    except Exception as e:
        logger.error("Error during hybrid search execution", extra={"error": str(e)})
        return []


if __name__ == "__main__":
    sample_query = "How to fix error ERR_502_AUTH?"
    results = hybrid_search(query_text=sample_query, category="technical", match_count=3)
    
    print("\n--- Test Search Results ---")
    for idx, chunk in enumerate(results):
        print(f"{idx+1}. Citation: {chunk.get('citation_source')}")
        print(f"   Content: {chunk.get('chunk_content')[:150]}...\n")