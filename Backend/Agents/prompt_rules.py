"""Output rules shared by the three specialist drafting agents.

These exist because drafts can be dispatched to a client without a human in the
loop (the Zapier workflow emails on a harness pass). Anything the model leaves
in the body ships verbatim.

Measured across 18 stored drafts before these rules were added:
    starts with a "Subject:" line    6/18
    unfilled [placeholder]           6/18   [Client Name] [Your Name] [Email] [Phone]
    invented support email           4/18   support@nexusdesk.com
    invented phone number            2/18   +1 (800) 555-0123

Keep this as the single source so the three agents cannot drift apart.
"""

SIGN_OFF = "Devoxi Support Team"

DRAFT_OUTPUT_RULES = f"""
--- REPLY FORMATTING RULES (STRICT) ---
The value of "suggested_draft" is the email body and is sent to the client
exactly as written, with no human editing step. Therefore:

1. NO SUBJECT LINE. Do not begin with "Subject:" or restate the subject in any
   form. Start directly with the greeting. The mail system sets the subject.

2. NO PLACEHOLDERS. Never emit bracketed or templated fields such as
   [Client Name], [Your Name], [Email], [Phone], {{name}} or <name>. You do not
   know the recipient's name. Open with "Dear Customer," and nothing else.

3. NO INVENTED CONTACT DETAILS. Never write an email address, phone number,
   URL, ticket number, or office address unless that exact string appears in
   the retrieved compliance context above. Do not invent support lines,
   helpdesk addresses or portal links. If the client needs to be directed
   somewhere, say "reply to this email" instead.

4. SIGN OFF EXACTLY as:
       Best regards,
       {SIGN_OFF}
   Add nothing after that - no job title, no company footer, no contact block.

5. Cite only sources present in the retrieved context. Never claim a policy
   number, clause or page that is not shown to you.
--------------------------------------
"""

# Used when the model call fails; stored as the draft, so it obeys the same rules.
def fallback_reply(area: str) -> str:
    return (
        "Dear Customer,\n\n"
        f"Thank you for contacting Devoxi Support. We have received your {area} "
        "enquiry and a specialist is reviewing it now. We will follow up on this "
        "email thread shortly.\n\n"
        "Best regards,\n"
        f"{SIGN_OFF}"
    )
