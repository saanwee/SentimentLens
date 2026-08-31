import type { DriverItem, KpiCard, RoleMap, TranscriptFilter, TranscriptRow } from "./types";
import type { AnalysisKpi, AnalysisResponse, AnalysisSentence } from "@/types/analysis";

export const POSITIVE = "var(--sl-positive)";
export const NEUTRAL = "var(--sl-neutral)";
export const NEGATIVE = "var(--sl-negative)";

const POSITIVE_THRESHOLD = 0.1;
const NEGATIVE_THRESHOLD = -0.1;

export function sentColor(score: number): string {
  if (score > POSITIVE_THRESHOLD) return POSITIVE;
  if (score < NEGATIVE_THRESHOLD) return NEGATIVE;
  return NEUTRAL;
}

/** Red -> amber -> green ramp for the timeline ribbon, mixed in oklab. */
export function ribbonColor(score: number): string {
  const t = Math.max(-1, Math.min(1, score));
  if (t < 0) {
    const k = -t;
    return `color-mix(in oklab, ${NEUTRAL} ${Math.round((1 - k) * 100)}%, ${NEGATIVE})`;
  }
  return `color-mix(in oklab, ${NEUTRAL} ${Math.round((1 - t) * 100)}%, ${POSITIVE})`;
}

/** Signed, fixed-precision score label, e.g. "+0.42", "−0.35", "0.00". */
export function fmt(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return sign + Math.abs(value).toFixed(2);
}

const FORMAT_LABELS: Record<AnalysisResponse["format"], string> = {
  whatsapp: "WhatsApp export",
  call_transcript: "Call transcript",
  unknown: "Unrecognised format",
};

export function formatDisplayLabel(format: AnalysisResponse["format"]): string {
  return FORMAT_LABELS[format];
}

/** e.g. "31 Aug 2026, 17:12 IST" — always rendered in Indian Standard Time. */
export function formatAnalysedAt(iso: string): string {
  const date = new Date(iso);
  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(date);
  return `${datePart}, ${timePart} IST`;
}

const RESOLUTION_COLOR: Record<AnalysisResponse["resolution"]["status"], string> = {
  Resolved: POSITIVE,
  Partial: "var(--sl-neutral-soft-text)",
  Unresolved: NEGATIVE,
  Unknown: "var(--sl-text-250)",
};

/** Maps an AnalysisKpi (content contract) to a KpiCard (presentation),
 * inferring delta arrow/color generically from a leading sign in the value
 * rather than special-casing by KPI key. */
function toKpiCard(kpi: AnalysisKpi, valueColorOverride?: string): KpiCard {
  const signed = /^[+−-]/.test(kpi.value);
  const positive = kpi.value.startsWith("+");
  const negative = kpi.value.startsWith("−") || kpi.value.startsWith("-");
  const deltaColor = positive ? POSITIVE : negative ? NEGATIVE : "var(--sl-text-250)";

  return {
    key: kpi.key,
    label: kpi.label,
    value: kpi.value,
    delta: kpi.available && signed ? (positive ? "▲" : "▼") : "",
    deltaColor,
    foot: kpi.available ? kpi.footnote : kpi.unavailable_reason ?? kpi.footnote,
    ok: kpi.available,
    valueColor: kpi.available ? (valueColorOverride ?? (signed ? deltaColor : "var(--sl-text-900)")) : "var(--sl-grey-mute)",
    tip: kpi.available ? "" : kpi.unavailable_reason ?? "",
  };
}

export interface DashboardAnalysis {
  count: number;
  mean: number;
  scoreText: string;
  label: AnalysisResponse["overall_sentiment"]["label"];
  color: string;
  mixed: boolean;
  verdictNote: string;
  posPct: number;
  neuPct: number;
  negPct: number;
  confidencePct: number;
  kpis: KpiCard[];
  drivers: DriverItem[];
  rows: TranscriptRow[];
  ribbonColors: string[];
  hoverItems: Array<{ name: string; text: string; score: string }>;
  custPoints: string;
  agentPoints: string;
  rollPoints: string;
  midLabel: string;
  lastLabel: string;
}

export interface AnalysisOptions {
  roles: RoleMap;
  filter: TranscriptFilter;
  translated: boolean;
}

/** X/Y chart geometry: sentence index -> position on a 1000x200 viewBox. */
const chartX = (i: number, n: number) => ((i + 0.5) / n) * 1000;
const chartY = (score: number) => 100 - score * 95;

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function buildLine(sentences: AnalysisSentence[], speakerId: string): string {
  const n = sentences.length;
  return sentences
    .map((s, i) => (s.speaker_id === speakerId ? `${chartX(i, n).toFixed(1)},${chartY(s.score).toFixed(1)}` : null))
    .filter((point): point is string => point !== null)
    .join(" ");
}

function buildRollingMean(sentences: AnalysisSentence[]): string {
  const n = sentences.length;
  const scores = sentences.map((s) => s.score);
  return sentences
    .map((_, i) => {
      const window = scores.slice(Math.max(0, i - 4), i + 1);
      return `${chartX(i, n).toFixed(1)},${chartY(average(window)).toFixed(1)}`;
    })
    .join(" ");
}

export function computeDashboardAnalysis(response: AnalysisResponse, options: AnalysisOptions): DashboardAnalysis {
  const { roles, filter, translated } = options;
  const { sentences } = response;
  const n = sentences.length;
  const scores = sentences.map((s) => s.score);
  const mean = average(scores);

  const pos = scores.filter((v) => v > POSITIVE_THRESHOLD).length;
  const neg = scores.filter((v) => v < NEGATIVE_THRESHOLD).length;
  const neu = n - pos - neg;
  const pct = (k: number) => Math.round((k / n) * 100);

  // The verdict label/color follow the *real* mean of the sentence scores —
  // the same numbers driving posPct/negPct below — not the model's own
  // self-reported overall_sentiment.score. Models are unreliable at
  // aggregating 30+ numbers consistently with themselves, the same failure
  // mode as the "model"/"analysed_at" self-report issue.
  const label = mean > POSITIVE_THRESHOLD ? "Positive" : mean < NEGATIVE_THRESHOLD ? "Negative" : "Neutral";
  const verdictColor = sentColor(mean);

  const nameOf = (speakerId: string) => response.participants.find((p) => p.speaker_id === speakerId)?.name ?? speakerId;
  const roleOf = (speakerId: string) => roles[speakerId];

  const kpis: KpiCard[] = [
    ...response.kpis.map((k) => toKpiCard(k)),
    toKpiCard(
      {
        key: "resolution",
        label: "Resolution",
        value: response.resolution.status,
        available: true,
        unavailable_reason: null,
        footnote: response.resolution.note,
      },
      RESOLUTION_COLOR[response.resolution.status]
    ),
  ];

  const driverIndices = [...sentences]
    .map((s, i) => ({ i, abs: Math.abs(s.score) }))
    .sort((a, b) => b.abs - a.abs)
    .slice(0, 3)
    .map((d) => d.i)
    .sort((a, b) => a - b);

  const drivers: DriverItem[] = driverIndices.map((i) => {
    const s = sentences[i];
    return {
      index: i,
      text: s.text,
      score: fmt(s.score),
      scoreColor: sentColor(s.score),
      who: `${nameOf(s.speaker_id)} · sentence ${i + 1}`,
      reason: s.reasoning,
    };
  });

  const rows: TranscriptRow[] = sentences
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => filter === "All" || roleOf(s.speaker_id) === filter)
    .map(({ s, i }) => {
      const showGloss = !!s.translated_text;
      const role = roleOf(s.speaker_id);
      return {
        idx: i,
        name: nameOf(s.speaker_id),
        nameColor: "var(--sl-navy-800)",
        time: response.timestamps_present ? `${s.time}${role ? ` · ${role}` : ""}` : (role ?? ""),
        text: translated && showGloss ? (s.translated_text as string) : s.text,
        gloss: translated ? (showGloss ? s.text : "") : showGloss ? (s.translated_text as string) : "",
        reason: s.reasoning,
        score: fmt(s.score),
        scoreColor: sentColor(s.score),
        unsure: s.low_confidence,
        chips: s.emotions.slice(0, 2),
      };
    });

  const participantIds = response.participants.map((p) => p.speaker_id);

  return {
    count: n,
    mean,
    scoreText: fmt(Number(mean.toFixed(2))),
    label,
    color: verdictColor,
    mixed: response.overall_sentiment.mixed,
    verdictNote: response.overall_sentiment.note,
    posPct: pct(pos),
    neuPct: pct(neu),
    negPct: pct(neg),
    confidencePct: Math.round(response.overall_sentiment.confidence * 100),
    kpis,
    drivers,
    rows,
    ribbonColors: sentences.map((s) => ribbonColor(s.score)),
    hoverItems: sentences.map((s) => ({ name: nameOf(s.speaker_id), text: s.text, score: fmt(s.score) })),
    custPoints: buildLine(sentences, participantIds[0] ?? ""),
    agentPoints: buildLine(sentences, participantIds[1] ?? ""),
    rollPoints: buildRollingMean(sentences),
    midLabel: `sentence ${Math.round(n / 2)}`,
    lastLabel: `sentence ${n}`,
  };
}
