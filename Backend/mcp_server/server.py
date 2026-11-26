import os
from mcp.server.fastmcp import FastMCP
from dotenv import load_dotenv
from supabase import create_client

from Backend.config import config
from Backend.logging_config import logger

load_dotenv()

SUPABASE_URL = config.SUPABASE_URL
SUPABASE_KEY = config.SUPABASE_SERVICE_ROLE_KEY
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

mcp = FastMCP("NexusDesk Enterprise Support MCP Server")

@mcp.tool()
def search_knowledge_base(query_text: str, category: str = "technical", match_count: int = None) -> list:
    if match_count is None:
        match_count = config.HYBRID_SEARCH_MATCH_COUNT
    
    logger.info("MCP Tool executing hybrid search", extra={"category": category, "match_count": match_count})
    try:
        from Backend.Reitrivers.match_knowledge_hybrid import hybrid_search
        return hybrid_search(query_text=query_text, category=category, match_count=match_count)
    except Exception as e:
        logger.error("MCP Tool Error - search_knowledge_base", extra={"error": str(e)})
        return [{"error": str(e)}]

@mcp.tool()
def verify_citations(citation_sources: list) -> dict:
    logger.info("MCP Tool verifying citation sources", extra={"sources": citation_sources})
    try:
        response = supabase.table("knowledge_chunks").select("citation_source").execute()
        all_sources = {row["citation_source"] for row in response.data} if response.data else set()

        valid_citations = []
        invalid_citations = []

        for source in citation_sources:
            if source in all_sources:
                valid_citations.append(source)
            else:
                invalid_citations.append(source)

        return {
            "status": "verified" if not invalid_citations else "warnings_found",
            "valid_sources": valid_citations,
            "unverified_sources": invalid_citations
        }
    except Exception as e:
        logger.error("MCP Tool Error - verify_citations", extra={"error": str(e)})
        return {"error": str(e)}

if __name__ == "__main__":
    mcp.run()