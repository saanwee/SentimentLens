# Building the n8n workflow

Six nodes plus a retry loop, matching the required `UI → n8n → AI` architecture. This file is the build guide; the actual workflow, once built, gets exported here too (`workflow.json`) per the repo-hygiene step below.

## Get an n8n instance

Pick one — the workflow itself is identical either way:

- **n8n Cloud** (fastest, zero setup): sign up for the free trial at n8n's site, and you get a hosted instance immediately.
- **Local via Docker**: `docker run -d --name sentimentlens-n8n -p 5678:5678 -v sentimentlens_n8n_data:/home/node/.n8n -e N8N_SECURE_COOKIE=false n8nio/n8n`, then open `http://localhost:5678`.

## The nodes

### 1. Webhook

- HTTP Method: `POST`
- Path: anything, e.g. `analyze`
- Copy the **Test URL** while building; once you activate the workflow, switch to the **Production URL** — that's what goes in `N8N_WEBHOOK_URL`.

### 2. IF — secret check

- Condition: `{{ $json.headers['x-api-secret'] }}` **equals** a value you choose (this becomes `N8N_SECRET`).
- **False** branch → a **Respond to Webhook** node, response code `401`, body `{"error":"Unauthorized"}`.
- **True** branch → continue to node 3.

### 3. Code — normalizer

Paste the contents of [`code-normalizer.js`](./code-normalizer.js). It expects `$json.body.text` and `$json.body.fileName` on the incoming item — the Webhook node nests the actual POST body under `.body`, alongside `.headers` / `.query` / `.params` (send `text`/`fileName` as the webhook's JSON body from `/api/analyze`).

### 4. HTTP Request — OpenAI

- Method: `POST`
- URL: `https://api.openai.com/v1/chat/completions`
- Authentication: **Predefined Credential Type** → create an OpenAI credential in n8n's Credentials store with your API key. Never paste the key into the node body itself.
- Body (JSON):
  ```json
  {
    "model": "gpt-4o-mini",
    "temperature": 0,
    "messages": [
      { "role": "system", "content": "<paste the system prompt from prompts/analysis.md>" },
      { "role": "user", "content": "={{ JSON.stringify($json) }}" }
    ],
    "response_format": {
      "type": "json_schema",
      "json_schema": {
        "name": "analysis_response",
        "strict": true,
        "schema": "You are a support-conversation sentiment analyst. You will be given a raw conversation transcript — a WhatsApp export, a call transcript, or something completely different. The conversation may be in English, or a mix of English and romanized Hindi (Hinglish). Analyze it and return a JSON object matching the provided schema exactly. Do not include any commentary outside the JSON."
      }
    }
  }
  ```
- **Timeout**: ~50 seconds (Settings tab) — comfortably under Vercel's function limit, so a hung call fails cleanly instead of hanging your app.

### 5. Code — parse + KPIs + assemble

Paste the contents of [`code-assemble.js`](./code-assemble.js). It parses the model's JSON, appends the two deterministic KPIs (sentiment lift, median response time — computed here, not by the model), and returns the final object.

### 6. Respond to Webhook

Response body: `={{ $json }}`. Response code `200`.

### The retry loop

Add an IF node right after node 5 checking whether it threw (n8n surfaces this as the node's error output — wire the Code node's **error output** branch, not a data condition) back to node 4, once. n8n's node settings has a "Retry On Fail" option you can also just enable directly on the HTTP Request node (set max tries to 2) as a simpler alternative to a separate IF node.

## Testing before touching the frontend

```bash
curl -X POST "<test-url>" \
  -H "Content-Type: application/json" \
  -H "x-api-secret: <your N8N_SECRET>" \
  -d '{"text": "Caller: hi\nAgent: hello", "fileName": "test.txt"}'
```

Confirm the response validates against `AnalysisResponseSchema` before wiring `/api/analyze` to call it (Step 5 — set `N8N_WEBHOOK_URL` / `N8N_SECRET`, flip `USE_FIXTURE=false`).

## Repo hygiene

- Export the finished workflow: n8n's canvas menu → **Download** → save as `n8n/workflow.json`.
- Before committing it, `grep -i "sk-" n8n/workflow.json` — a credential-store reference is safe, a pasted key is not.
- Screenshot the canvas into the README for the architecture rubric.
