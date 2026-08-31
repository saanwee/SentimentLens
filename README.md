# SentimentLens

Upload a support conversation, a WhatsApp export or a call transcript, and get back a full sentiment breakdown: an overall verdict, sentence-by-sentence scoring, and a set of KPIs a real support team would actually care about, all on one dashboard.

Built for the **Sentiment Analyzer (Full-Stack + AI)** assignment.

**Live demo:** _add your deployed link here_

---

## What it does, in plain terms

1. You create an account and then log in.
2. You upload a `.txt` conversation (or pick one of three ready-made samples).
3. That text is sent to an AI model, which reads the whole conversation and scores it, how positive or negative each sentence is, what emotions show up, whether the issue got resolved, and a handful of other judgment calls.
4. The result comes back to a dashboard: an overall Positive/Negative/Neutral verdict, a sentiment trajectory chart, the highest-impact sentences and why they scored the way they did, and a KPI strip.
5. Every analysis you run is saved, so you can come back and re-open past ones from the sidebar.

---

## Automation flow (n8n)

![n8n workflow](public/n8n-workflow.png)

Frontend never calls OpenAI directly — only this n8n workflow does, matching the required `UI → n8n → AI` separation. `Webhook` receives the upload → `If` checks a secret key → `Code in JavaScript` splits the raw text into speaker turns → `HTTP Request` sends it to OpenAI (gpt-4o) for scoring → `Code in JavaScript1` parses the AI's answer and adds the KPIs that are pure math, not judgment → `Respond to Webhook1` sends the result back. The `false` branch just rejects requests without the right key.

---

**KPIs implemented:**
- **Predicted CSAT** — the AI's estimate of how the customer would rate the interaction, 1–5
- **Sentiment lift** — first quarter of the conversation vs. the last quarter, so you can see whether the call got better or worse
- **Median agent response time** — how long the agent typically took to reply (only shown when the file actually has timestamps)
- **Resolution status** — Resolved / Partial / Unresolved / Unknown, with a one-line note explaining the call

---

## Creativity — extras beyond the brief

- **Charts**: a sentiment trajectory chart across the whole conversation, with a rolling average line and a colour-coded ribbon you can hover over sentence-by-sentence
- **Emotion detection**: each sentence is tagged with the specific emotions the model picked up on, shown as chips in the transcript
- **Conversation summary**: a 3–5 sentence recap of how the call started, what changed, and what's still open — plus auto-generated tags (Intent / Root cause / Risk)
- **"Why this score"**: the three highest-impact sentences (best and worst) are pulled out separately with their reasoning, so you don't have to read the whole transcript to see what drove the verdict
- **Multilingual support**: handles Hindi/English code-switching ("Hinglish") transcripts specifically, with an English translation toggle per sentence and automatic language-mix detection
- **Editable roles**: if the AI mis-guesses who's the customer vs. the agent, you can fix it from the dashboard and the chart/KPIs recalculate


---
