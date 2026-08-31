import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { AnalysisResponseSchema, type AnalysisResponse } from "@/types/analysis";
import { computeDerivedKpis } from "./kpis";

export interface AnalyzeInput {
  text: string;
  fileName: string;
}

/** Not exported — thrown only for genuinely unexpected states (a malformed
 * fixture file), which callers should treat as a 500, not a user error. */
class AnalysisBackendError extends Error {}

function loadFixture(relativePath: string): unknown {
  const fixturePath = path.join(process.cwd(), relativePath);
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  // Real usage should reflect when it actually ran, not the fixture's
  // frozen authoring timestamp.
  fixture.analysed_at = new Date().toISOString();
  return fixture;
}

function validate(fixture: unknown): AnalysisResponse {
  const parsed = AnalysisResponseSchema.safeParse(fixture);
  if (!parsed.success) {
    throw new AnalysisBackendError("Fixture does not match AnalysisResponseSchema: " + JSON.stringify(parsed.error.issues));
  }
  return parsed.data;
}

/**
 * The single implementation both the public `/api/analyze` route and the
 * "Analyse conversation" Server Action call into, so there's exactly one
 * place that decides fixture vs. real backend.
 */
export async function analyzeConversation(input: AnalyzeInput): Promise<AnalysisResponse> {
  if (process.env.USE_FIXTURE === "true") {
    // TEMPORARY, fixture-mode only: picks between two canned personas by
    // filename so the demo can show both a Positive/Mixed and a Negative
    // verdict before n8n exists. A real backend (Step 4/5) reads `text`,
    // not the filename — this branch disappears once that's wired up.
    const isEnglishCallSample = /support-call-2026-08-14|chat-export-plain/.test(input.fileName);
    const fixture = isEnglishCallSample
      ? loadFixture("fixtures/sample-response-negative.json")
      : loadFixture("fixtures/sample-response.json");
    const response = validate(fixture);
    // Match what n8n's code-assemble.js does for the real path: derived
    // KPIs are computed once, here, before the response ever reaches the
    // client — not again on the client side, which would duplicate them.
    return { ...response, kpis: [...response.kpis, ...computeDerivedKpis(response)] };
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_SECRET;
  if (!webhookUrl || !secret) {
    throw new AnalysisBackendError("N8N_WEBHOOK_URL / N8N_SECRET are not set.");
  }

  // Slightly longer than the HTTP Request node's own 50s timeout (see
  // n8n/README.md), so n8n times out first and we get its clean error
  // response rather than aborting the fetch ourselves mid-flight.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);

  let res: Response;
  try {
    res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-secret": secret },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
  } catch (err) {
    const reason = err instanceof Error && err.name === "AbortError" ? "timed out" : "network error";
    throw new AnalysisBackendError(`Could not reach the analysis backend (${reason}).`);
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    throw new AnalysisBackendError(`Analysis backend returned ${res.status}.`);
  }

  const body = await res.json().catch(() => null);
  const parsed = AnalysisResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new AnalysisBackendError("Analysis backend response does not match AnalysisResponseSchema: " + JSON.stringify(parsed.error.issues));
  }
  return parsed.data;
}
