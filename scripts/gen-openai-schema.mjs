import { z } from "zod";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AnalysisResponseSchema } from "../src/types/analysis.ts";

// Generates the OpenAI Structured Outputs JSON schema straight from
// AnalysisResponseSchema, so the schema pasted into the Playground / n8n's
// HTTP Request node can never drift from src/types/analysis.ts. Re-run this
// (npm run gen:schema) any time the contract changes.

const here = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(here, "..", "prompts", "analysis.schema.json");

const schema = z.toJSONSchema(AnalysisResponseSchema, { target: "draft-7" });
fs.writeFileSync(outPath, JSON.stringify(schema, null, 2) + "\n");
console.log("Wrote", outPath);
