import { test } from "node:test";
import assert from "node:assert/strict";
import { computeMedianResponseTimeKpi, computeSentimentLiftKpi } from "./kpis.ts";
import type { AnalysisResponse, AnalysisSentence } from "@/types/analysis";

function sentence(overrides: Partial<AnalysisSentence>): AnalysisSentence {
  return {
    index: 0,
    speaker_id: "C",
    time: null,
    text: "",
    translated_text: null,
    score: 0,
    emotions: [],
    reasoning: "",
    low_confidence: false,
    ...overrides,
  };
}

function response(overrides: Partial<AnalysisResponse>): AnalysisResponse {
  return {
    model: "test",
    analysed_at: "2026-01-01T00:00:00Z",
    format: "call_transcript",
    timestamps_present: true,
    language_mix: null,
    participants: [
      { speaker_id: "C", name: "Caller", role: "Customer" },
      { speaker_id: "A", name: "Agent", role: "Agent" },
    ],
    sentences: [],
    overall_sentiment: { label: "Neutral", score: 0, confidence: 1, mixed: false, note: "" },
    resolution: { status: "Unknown", note: "" },
    kpis: [],
    summary: "",
    tags: [],
    ...overrides,
  };
}

test("sentiment lift is positive when the conversation ends better than it starts", () => {
  const sentences = [-0.6, -0.5, 0.5, 0.6].map((score, index) => sentence({ index, score }));
  const kpi = computeSentimentLiftKpi(sentences);
  assert.equal(kpi.value, "+1.20");
  assert.equal(kpi.available, true);
});

test("sentiment lift is negative when the conversation sours", () => {
  const sentences = [0.6, 0.5, -0.5, -0.6].map((score, index) => sentence({ index, score }));
  const kpi = computeSentimentLiftKpi(sentences);
  assert.equal(kpi.value, "−1.20");
});

test("median response time is unavailable without timestamps", () => {
  const kpi = computeMedianResponseTimeKpi(response({ timestamps_present: false }));
  assert.equal(kpi.available, false);
  assert.equal(kpi.value, "—");
});

test("median response time is unavailable with no agent participant", () => {
  const r = response({
    participants: [{ speaker_id: "C", name: "Caller", role: "Customer" }],
    sentences: [sentence({ speaker_id: "C", time: "00:00" }), sentence({ speaker_id: "C", time: "00:10" })],
  });
  assert.equal(computeMedianResponseTimeKpi(r).available, false);
});

test("median response time measures the gap from a customer turn to the next agent reply", () => {
  const r = response({
    format: "call_transcript",
    sentences: [
      sentence({ index: 0, speaker_id: "C", time: "00:00" }),
      sentence({ index: 1, speaker_id: "A", time: "00:45" }),
      sentence({ index: 2, speaker_id: "C", time: "01:00" }),
      sentence({ index: 3, speaker_id: "A", time: "02:00" }),
    ],
  });
  const kpi = computeMedianResponseTimeKpi(r);
  assert.equal(kpi.available, true);
  // gaps: 45s, 60s -> median of two picks the higher (index 1) with this
  // implementation's Math.floor(n/2) selection.
  assert.equal(kpi.value, "1m 00s");
  assert.match(kpi.footnote, /2 measured gaps/);
});

test("median response time renders whole minutes for whatsapp's minute-resolution timestamps", () => {
  const r = response({
    format: "whatsapp",
    sentences: [
      sentence({ index: 0, speaker_id: "C", time: "10:00" }),
      sentence({ index: 1, speaker_id: "A", time: "10:03" }),
    ],
  });
  assert.equal(computeMedianResponseTimeKpi(r).value, "3m");
});
