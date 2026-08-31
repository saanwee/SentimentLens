import { z } from "zod";

/**
 * The contract every analysis producer (fixture, n8n → OpenAI, or any future
 * backend) must satisfy, and the only shape the dashboard is allowed to
 * assume. Modelled for OpenAI Structured Outputs strict mode: every field is
 * present (nothing optional), fields that are conceptually optional are
 * nullable instead.
 */

export const SentimentLabelSchema = z.enum(["Positive", "Negative", "Neutral"]);
export type SentimentLabel = z.infer<typeof SentimentLabelSchema>;

export const ConversationFormatSchema = z.enum(["whatsapp", "call_transcript", "unknown"]);
export type ConversationFormat = z.infer<typeof ConversationFormatSchema>;

export const ResolutionStatusSchema = z.enum(["Resolved", "Partial", "Unresolved", "Unknown"]);
export type ResolutionStatus = z.infer<typeof ResolutionStatusSchema>;

export const AnalysisParticipantSchema = z.object({
  speaker_id: z.string(),
  name: z.string(),
  role: z.string(),
});
export type AnalysisParticipant = z.infer<typeof AnalysisParticipantSchema>;

export const AnalysisSentenceSchema = z.object({
  index: z.number().int().nonnegative(),
  speaker_id: z.string(),
  time: z.string().nullable(),
  text: z.string(),
  translated_text: z.string().nullable(),
  score: z.number().min(-1).max(1),
  emotions: z.array(z.string()),
  reasoning: z.string(),
  low_confidence: z.boolean(),
});
export type AnalysisSentence = z.infer<typeof AnalysisSentenceSchema>;

/**
 * One KPI card. `available: false` renders the card greyed out with
 * `unavailable_reason` as its tooltip (e.g. "requires timestamps") instead
 * of disappearing — the strip is variable-length, never a fixed grid.
 */
export const AnalysisKpiSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
  available: z.boolean(),
  unavailable_reason: z.string().nullable(),
  footnote: z.string(),
});
export type AnalysisKpi = z.infer<typeof AnalysisKpiSchema>;

export const AnalysisTagSchema = z.object({
  category: z.string(),
  value: z.string(),
});
export type AnalysisTag = z.infer<typeof AnalysisTagSchema>;

export const AnalysisResponseSchema = z.object({
  model: z.string(),
  analysed_at: z.string(),
  format: ConversationFormatSchema,
  timestamps_present: z.boolean(),
  language_mix: z.array(z.object({ language: z.string(), share: z.number().min(0).max(1) })).nullable(),
  participants: z.array(AnalysisParticipantSchema),
  sentences: z.array(AnalysisSentenceSchema),
  overall_sentiment: z.object({
    label: SentimentLabelSchema,
    score: z.number().min(-1).max(1),
    confidence: z.number().min(0).max(1),
    mixed: z.boolean(),
    note: z.string(),
  }),
  resolution: z.object({
    status: ResolutionStatusSchema,
    note: z.string(),
  }),
  /** Judgment-based KPIs only (e.g. predicted CSAT). Deterministic ones —
   * sentiment lift, median response time — are computed client-side in
   * lib/kpis.ts from `sentences`, not asked of the model. */
  kpis: z.array(AnalysisKpiSchema),
  summary: z.string(),
  tags: z.array(AnalysisTagSchema),
});
export type AnalysisResponse = z.infer<typeof AnalysisResponseSchema>;
