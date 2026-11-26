from typing import TypedDict, List, Dict, Any, Optional

class CopilotState(TypedDict):
    """
    DEVOXI Enterprise AI Support Copilot - System Pipeline State
    Yeh base state overall workflow mein ek agent node se doosre agent node
    tak data carry karti hai.
    """

    # ==========================================
    # 1. INGESTION & TICKET DATA (Initial Email)
    # ==========================================
    ticket_id: str                      # Supabase 'tickets' table ki unique ID
    client_email: str                   # Support email bhejne wale ka email address
    email_subject: str                  # Email ka subject title
    email_body: str                     # Client ka raw email text message
    ticket_priority: str                # Priority level: 'low', 'medium', 'high', 'urgent'
    ticket_status: str                  # Current ticket status: 'pending', 'processing', 'draft_ready', 'approved', 'escalated'
    
    # ==========================================
    # 2. ROUTER AGENT VARIABLES
    # ==========================================
    # Classification category (Technical, Billing, ya Policy)
    assigned_category: str              # 'technical', 'billing', ya 'policy'
    router_reasoning: str               # Router Agent ka classification ka reason/explanation

    # ==========================================
    # 3. HYBRID RAG RETRIEVER VARIABLES
    # ==========================================
    # Vector + Keyword Hybrid Search ke baad mile huye knowledge chunks
    retrieved_knowledge_chunks: List[Dict[str, Any]]  # Matching policy/manual chunks (content, citation, score)
    retrieved_past_tickets: List[Dict[str, Any]]      # Anamnesis Memory se purani resolved tickets
    search_query_used: str                             # Hybrid search ke liye generated search query

    # ==========================================
    # 4. SPECIALIST DRAFTING AGENT VARIABLES
    # ==========================================
    ai_suggested_reply: str             # AI specialist agent ka tayyar kiya hua draft reply
    citation_sources: List[str]         # Manuals aur compliance books se liye gaye references/citations links

    # ==========================================
    # 5. HARNESS & GUARDRAIL AGENT VARIABLES
    # ==========================================
    confidence_score: float             # AI response ki confidence rating (e.g., 0.95 / 1.0)
    harness_status: str                 # Safety check result: 'passed' ya 'flagged_for_review'
    harness_rejection_reason: str       # Agar reply check fail ho jaye to reason

    # ==========================================
    # 6. HUMAN-IN-THE-LOOP & OUTBOUND VARIABLES
    # ==========================================
    is_human_approved: bool             # Human Agent ne draft approve kiya hai ya nahi
    final_edited_reply: str             # Human agent ka review/edit karne ke baad final reply
    sent_via_zapier: bool               # Success flag: Client ko Zapier webhook se email chali gayi ya nahi

    # ==========================================
    # 7. METRICS & OBSERVABILITY VARIABLES
    # ==========================================
    # Snowplow-Style Analytics & Token Tracker
    total_tokens_burned: int            # Is ticket execution mein total API tokens used (Prompt + Completion)
    prompt_tokens_burned: int           # Sirf prompt/input tokens
    completion_tokens_burned: int       # Sirf completion/output tokens
    execution_latency_seconds: float   # Full pipeline chalne ka time (seconds mein)
    agent_execution_logs: List[str]     # Live reasoning logs feed (AG-UI Dashboard par real-time dikhane ke liye)

    #===========================================
    #8. ANAMNESIS Variable 
    #===========================================
    anamnesis_matched: bool 