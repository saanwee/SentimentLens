import type { AnalysisKpi, AnalysisResponse, AnalysisSentence } from "@/types/analysis";

/** "HH:MM" or "MM:SS" — either way, a two-part colon time. Unit-agnostic on
 * purpose: the caller decides how to read the delta back out. */
function parseClock(time: string | null): number | null {
  if (!time) return null;
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function fmtSigned(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return sign + Math.abs(value).toFixed(2);
}

/** First quarter vs last quarter of the conversation, by raw score. */
export function computeSentimentLiftKpi(sentences: AnalysisSentence[]): AnalysisKpi {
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

/** Median gap between a non-agent turn and the agent's next reply. Requires
 * timestamps and at least one participant with the "Agent" role. */
export function computeMedianResponseTimeKpi(response: AnalysisResponse): AnalysisKpi {
  const base = {
    key: "median_response_time",
    label: "Median response time",
  };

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

  const gaps: number[] = [];
  for (let i = 1; i < response.sentences.length; i++) {
    const prev = response.sentences[i - 1];
    const cur = response.sentences[i];
    if (!agentIds.has(cur.speaker_id) || agentIds.has(prev.speaker_id)) continue;
    const t1 = parseClock(prev.time);
    const t2 = parseClock(cur.time);
    if (t1 !== null && t2 !== null && t2 >= t1) gaps.push(t2 - t1);
  }

  if (gaps.length === 0) {
    return {
      ...base,
      value: "—",
      available: false,
      unavailable_reason: "No measurable agent reply gaps in this conversation.",
      footnote: "Not available for this file.",
    };
  }

  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  // Call transcripts use mm:ss elapsed timers; WhatsApp exports only have
  // minute-resolution wall-clock times, so seconds would be false precision.
  const value =
    response.format === "call_transcript"
      ? `${Math.floor(median / 60)}m ${String(median % 60).padStart(2, "0")}s`
      : `${median}m`;

  return {
    ...base,
    value,
    available: true,
    unavailable_reason: null,
    footnote: `Agent replies, ${gaps.length} measured gap${gaps.length === 1 ? "" : "s"}.`,
  };
}

/** Deterministic KPIs computed from the response, appended after the
 * model-authored ones (e.g. predicted CSAT) in the strip. */
export function computeDerivedKpis(response: AnalysisResponse): AnalysisKpi[] {
  return [computeSentimentLiftKpi(response.sentences), computeMedianResponseTimeKpi(response)];
}
