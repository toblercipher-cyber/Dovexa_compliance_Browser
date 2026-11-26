import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SUPABASE_URL = os.getenv("SUPABASE_URL")
    SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")
    DATABASE_URL = os.getenv("DATABASE_URL")
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    # langchain-google-genai also honours GOOGLE_API_KEY; accept either.
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

    # Model ids are env-overridable: provider catalogues change, and the
    # previous hard-coded llama-3.3-70b-versatile / gemini-1.5-pro are both
    # 404 on these keys.
    # A stalled provider call used to hang indefinitely (90s observed), which
    # blows past Zapier's ~30s webhook budget. Fail fast instead.
    LLM_TIMEOUT_SECONDS = float(os.getenv("LLM_TIMEOUT_SECONDS", "20"))
    LLM_MAX_RETRIES = int(os.getenv("LLM_MAX_RETRIES", "1"))

    GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
    EMBEDDING_API_KEY = os.getenv("EMBEDDING_API_KEY")

    HYBRID_SEARCH_MATCH_COUNT = int(os.getenv("HYBRID_SEARCH_MATCH_COUNT", "4"))
    ANAMNESIS_SIMILARITY_THRESHOLD = float(os.getenv("ANAMNESIS_SIMILARITY_THRESHOLD", "0.90"))
    ANAMNESIS_MATCH_COUNT = int(os.getenv("ANAMNESIS_MATCH_COUNT", "1"))
    # 0.85 per Dovexa_Copilot.docx §3. Safety-critical since the Zapier flow
    # auto-sends on a harness pass with no human in the loop.
    HARNESS_CONFIDENCE_THRESHOLD = float(os.getenv("HARNESS_CONFIDENCE_THRESHOLD", "0.85"))
    EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2")
    EMBEDDING_DIMENSION = int(os.getenv("EMBEDDING_DIMENSION", "384"))

    SUPABASE_RPC_TIMEOUT = int(os.getenv("SUPABASE_RPC_TIMEOUT", "30"))
    SUPABASE_RPC_MAX_RETRIES = int(os.getenv("SUPABASE_RPC_MAX_RETRIES", "3"))
    SUPABASE_RPC_RETRY_DELAY = float(os.getenv("SUPABASE_RPC_RETRY_DELAY", "1.0"))

    # --- API layer ---
    API_HOST = os.getenv("API_HOST", "127.0.0.1")
    API_PORT = int(os.getenv("API_PORT", "8000"))
    CORS_ORIGINS = [o.strip() for o in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]
    ZAPIER_WEBHOOK_URL = os.getenv("ZAPIER_WEBHOOK_URL", "")
    # Shared secret for the public Zapier webhook. Empty = endpoint is open,
    # which is only safe while the server is not tunnelled to the internet.
    WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "")
    MANAGER_WEBHOOK_URL = os.getenv("MANAGER_WEBHOOK_URL", "")

    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    LOG_FORMAT = os.getenv("LOG_FORMAT", "%(asctime)s - %(name)s - %(levelname)s - %(message)s")

config = Config()