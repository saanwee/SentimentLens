// n8n Code node #5 ("parse + KPIs + assemble"). Plain-JS port of
// src/lib/kpis.ts's deterministic KPI logic (source of truth — has the
// test suite, npm test) plus the final response assembly.
//
// Expects the previous node (HTTP Request to OpenAI) to have returned the
// model's JSON in `json.choices[0].message.content` (chat completions
// shape — adjust the path if you're on a different OpenAI endpoint).
// Throws on invalid JSON so the retry-loop IF node can catch it.

function parseClock(time) {
  if (!time) return null;
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function average(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function fmtSigned(value) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return sign + Math.abs(value).toFixed(2);
}

function computeSentimentLiftKpi(sentences) {
  const scores = sentences.map((s) => s.score);
  const n = scores.length;
  const quarter = Math.max(1, Math.round(n / 4));
  const lift = average(scores.slice(-quarter)) - average(scores.slice(0, quarter));
  return {
    key: "sentiment_lift",
    label: "Sentiment lift",
    value: fmtSigned(lift),
    available: true,
    unavailable_reason: null,
    footnote: "First quarter vs last quarter of the conversation.",
  };
}

function computeMedianResponseTimeKpi(response) {
  const base = { key: "median_response_time", label: "Median response time" };
  const agentIds = new Set(response.participants.filter((p) => p.role === "Agent").map((p) => p.speaker_id));

  if (!response.timestamps_present || agentIds.size === 0) {
    return {
      ...base,
      value: "—",
      available: false,
      unavailable_reason: "Requires timestamps — this export has none, so reply gaps can't be measured.",
      footnote: "Not available for this file.",
    };
  }

  const gaps = [];
  for (let i = 1; i < response.sentences.length; i++) {
    const prev = response.sentences[i - 1];
    const cur = response.sentences[i];
    if (!agentIds.has(cur.speaker_id) || agentIds.has(prev.speaker_id)) continue;
    const t1 = parseClock(prev.time);
    const t2 = parseClock(cur.time);
    if (t1 !== null && t2 !== null && t2 >= t1) gaps.push(t2 - t1);
  }

  if (gaps.length === 0) {
    return { ...base, value: "—", available: false, unavailable_reason: "No measurable agent reply gaps in this conversation.", footnote: "Not available for this file." };
  }

  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  const value =
    response.format === "call_transcript"
      ? `${Math.floor(median / 60)}m ${String(median % 60).padStart(2, "0")}s`
      : `${median}m`;

  return { ...base, value, available: true, unavailable_reason: null, footnote: `Agent replies, ${gaps.length} measured gap${gaps.length === 1 ? "" : "s"}.` };
}

// --- n8n entry point ---
const apiResponse = $input.first().json;
const raw = apiResponse.choices[0].message.content;

let response;
try {
  response = JSON.parse(raw);
} catch (err) {
  throw new Error("Model did not return valid JSON: " + err.message);
}

// Never trust the model's own self-reported `model` field inside its
// generated content — models routinely confabulate their own identity
// (e.g. claiming "gpt-3.5-turbo" while gpt-4o-mini actually ran). The API
// response's own top-level `model` field is authoritative; likewise,
// `analysed_at` should be the real request time, not whatever the model
// guessed.
response.model = apiResponse.model;
response.analysed_at = new Date().toISOString();

const derivedKpis = [computeSentimentLiftKpi(response.sentences), computeMedianResponseTimeKpi(response)];
response.kpis = [...response.kpis, ...derivedKpis];

return [{ json: response }];
