"""LLM providers.

Per Dovexa_Technichal_Details.docx the split is Groq (routing + guardrails)
and Gemini Flash (specialist drafting).

Model ids come from config so a provider catalogue change does not require a
code edit — the previously hard-coded `llama-3.3-70b-versatile` and
`gemini-1.5-pro` both return 404 on the current keys.
"""

from typing import Any

from Backend.config import config
from Backend.logging_config import logger

gemini_llm = None
groq_llm = None

try:
    from langchain_groq import ChatGroq

    if config.GROQ_API_KEY:
        groq_llm = ChatGroq(
            model=config.GROQ_MODEL,
            groq_api_key=config.GROQ_API_KEY,
            temperature=0.2,
            timeout=config.LLM_TIMEOUT_SECONDS,
            max_retries=config.LLM_MAX_RETRIES,
        )
        logger.info("Groq provider ready", extra={"model": config.GROQ_MODEL})
    else:
        logger.warning("GROQ_API_KEY missing — Groq provider disabled")
except Exception as e:  # noqa: BLE001 - never block startup on a provider
    logger.error("Groq provider init failed", extra={"error": str(e)})

try:
    from langchain_google_genai import ChatGoogleGenerativeAI

    if config.GEMINI_API_KEY:
        gemini_llm = ChatGoogleGenerativeAI(
            model=config.GEMINI_MODEL,
            google_api_key=config.GEMINI_API_KEY,
            temperature=0.2,
            timeout=config.LLM_TIMEOUT_SECONDS,
            max_retries=config.LLM_MAX_RETRIES,
        )
        logger.info("Gemini provider ready", extra={"model": config.GEMINI_MODEL})
    else:
        logger.warning("GEMINI/GOOGLE_API_KEY missing — Gemini provider disabled")
except Exception as e:  # noqa: BLE001
    logger.error("Gemini provider init failed", extra={"error": str(e)})


def to_text(content: Any) -> str:
    """Flatten a LangChain message `.content` to plain text.

    Gemini 3.x returns a list of content blocks rather than a string:
        [{"type": "text", "text": "...", "extras": {...}}]
    Calling .strip() on that raises AttributeError, so every agent routes its
    response through here.
    """
    if content is None:
        return ""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict):
                parts.append(block.get("text") or block.get("content") or "")
        return "".join(parts).strip()
    return str(content).strip()


def strip_code_fence(text: str) -> str:
    """Remove a ```json ... ``` wrapper if the model added one."""
    t = text.strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[1] if "\n" in t else t[3:]
        if t.rstrip().endswith("```"):
            t = t.rstrip()[:-3]
    return t.strip()


def drafting_llm():
    """Specialist drafting: Groq first, Gemini as fallback.

    Dovexa_Technichal_Details.docx lists Groq as Primary and Gemini Flash as
    Fallback; the code had that inverted. Measured 2026-11-17 on the same
    prompt: Groq 2.6-3.5s, Gemini 119-215s. Gemini breaches the Zapier webhook
    budget on its own, so it only makes sense as a standby.
    """
    return groq_llm or gemini_llm


def routing_llm():
    """Router + Harness: Groq first, Gemini as fallback."""
    return groq_llm or gemini_llm


def provider_status() -> dict:
    return {
        "groq": {"ready": groq_llm is not None, "model": config.GROQ_MODEL},
        "gemini": {"ready": gemini_llm is not None, "model": config.GEMINI_MODEL},
    }


def usage_of(response: Any) -> dict:
    """Extract token counts from a LangChain response.

    Both providers populate `usage_metadata` ({input_tokens, output_tokens,
    total_tokens}); Groq additionally mirrors it under response_metadata
    ["token_usage"]. Returns zeros when a provider reports nothing, so callers
    can always add the result.
    """
    um = getattr(response, "usage_metadata", None)
    if isinstance(um, dict) and um:
        inp = int(um.get("input_tokens") or 0)
        out = int(um.get("output_tokens") or 0)
        return {"input": inp, "output": out, "total": int(um.get("total_tokens") or inp + out)}

    rm = getattr(response, "response_metadata", None) or {}
    tu = rm.get("token_usage") or rm.get("usage") or {}
    if isinstance(tu, dict) and tu:
        inp = int(tu.get("prompt_tokens") or tu.get("input_tokens") or 0)
        out = int(tu.get("completion_tokens") or tu.get("output_tokens") or 0)
        return {"input": inp, "output": out, "total": int(tu.get("total_tokens") or inp + out)}

    return {"input": 0, "output": 0, "total": 0}


def add_usage(a: dict, b: dict) -> dict:
    return {
        "input": int(a.get("input", 0)) + int(b.get("input", 0)),
        "output": int(a.get("output", 0)) + int(b.get("output", 0)),
        "total": int(a.get("total", 0)) + int(b.get("total", 0)),
    }
