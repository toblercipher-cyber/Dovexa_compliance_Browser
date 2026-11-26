# NexusDesk AG-UI — Zapier Integration Setup

Step 1 (the FastAPI endpoint) is **built and tested**. Steps 2–4 run in your
ngrok / Zapier accounts and are listed here with exact values to paste.

---

## Step 1 — Endpoint (done)

`POST /api/v1/webhook/incoming-ticket` in
[`Frontend_Backend_pipeline/Fastapi_connection.py`](../Frontend_Backend_pipeline/Fastapi_connection.py).

It runs the real LangGraph pipeline (Anamnesis → Router → Hybrid Retrieval →
Specialist → Harness) rather than the simulated stub, then returns the decision
contract Zapier needs:

| Field | Meaning |
|---|---|
| `status` | `auto_resolved` or `flagged_for_review` |
| `send_auto_reply` | boolean the Filter node branches on |
| `customer_email` | echoed back for the Gmail **To** field |
| `reply_body` | the cited draft; empty string when held |

Extra fields (`ticket_id`, `confidence_score`, `category`, `citations`) are
returned for debugging — Zapier can ignore them.

Behaviour:

* Harness **passed** → ticket set to `approved`, audit row
  `ZapierAutomation | auto_reply_authorised`, reply returned.
* Harness **flagged** → ticket set to `escalated`, audit row
  `ZapierAutomation | held_for_review`, `reply_body` empty. The ticket appears
  in the AG-UI queue for manual review.
* Pipeline **error** → fails closed (`send_auto_reply: false`). A failed run
  never emails a client.

### Measured timings

| Case | Time |
|---|---|
| First request on a cold server (before fix) | **101 s** |
| First request after the startup warm-up | 13 s |
| Steady state | **8–12 s** |

Zapier's Webhooks action times out at about 30 s, so the warm-up matters: the
server now loads the embedding model and compiles the graph at boot.

---

## Step 2 — Expose the server

ngrok is **not installed** on this machine. Install it, add your authtoken, then:

```bash
ngrok http 8000
```

Copy the `https://....ngrok-free.app` forwarding URL.

### Set a shared secret first

The tunnel puts this endpoint on the public internet, and the server holds a
Supabase **service-role** key. Start the API with a secret so only Zapier can
call it:

```bash
WEBHOOK_SECRET=<a-long-random-string> .venv/Scripts/python.exe -m uvicorn Frontend_Backend_pipeline.Fastapi_connection:app --port 8000
```

With `WEBHOOK_SECRET` unset the endpoint is open to anyone who finds the URL.
Verified: wrong or missing header → `401`, correct header → `200`.

---

## Step 3 — Zapier nodes

### Node 1 · Trigger — Gmail → New Email
Your connected support inbox.

### Node 2 · Action — Webhooks by Zapier → Custom Request

* **Method**: `POST`
* **URL**: `<ngrok_url>/api/v1/webhook/incoming-ticket`
* **Headers**:
  * `Content-Type` → `application/json`
  * `X-Webhook-Secret` → the value of `WEBHOOK_SECRET`
* **Data**:

```json
{
  "customer_email": "{{1. From Email}}",
  "email_subject": "{{1. Subject}}",
  "email_body": "{{1. Body Plain}}"
}
```

Test the step; it should return `status`, `send_auto_reply` and `reply_body`.

### Node 3 · Filter by Zapier — Only continue if…

* `2. Send Auto Reply` → **(Boolean) Is true**

Held tickets stop here and wait in the AG-UI queue at `/workspace`.

### Node 4 · Action — Gmail → Send Email

* **To**: `{{1. From Email}}`
* **Subject**: `Re: {{1. Subject}}`
* **Body**: `{{2. Reply Body}}`

---

## Review model — decided

**Auto-reply without human review is the intended behaviour**, confirmed
2026-11-16. When the harness passes, Node 4 emails the client directly.

This supersedes the line in `Dovexa_Copilot.docx` that internal agents
"review, refine, or approve drafts before sending them to external clients,
ensuring 100% factual accuracy" — that document should be amended, or it will
read as an unmet requirement at review time.

What this means in practice:

* The **harness is now the only gate** between a generated draft and a client's
  inbox. Its threshold is `HARNESS_CONFIDENCE_THRESHOLD`, raised to **0.85** on
  2026-11-16 to match `Dovexa_Copilot.docx` §3 (it had shipped at 0.65). Check
  the value in force at `GET /api/health`.
* The AG-UI review queue at `/workspace` only ever receives **flagged**
  tickets. Passed tickets go straight to `approved`.
* Every automated send writes an audit row
  `ZapierAutomation | auto_reply_authorised` with the confidence score, so the
  full set of client-facing replies stays reconstructable from `audit_logs`.

Levers if the balance needs adjusting later: change
`HARNESS_CONFIDENCE_THRESHOLD` (env var, no code change), or point Node 4 at an
internal address so the automation runs end to end while a human still forwards.

**The guardrail does fire.** Two live examples:

* *"Force revoke all client tokens"* → flagged at 0.92. The draft contained a
  destructive CLI command, which the technical guardrail blocks. Held.
* *"Duplicate invoice charge"* → auto-resolved at 0.95 with four Billing Manual
  citations. Sent.
