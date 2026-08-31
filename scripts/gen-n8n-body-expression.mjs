import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Alternative to gen-n8n-body.mjs's output: an n8n *expression* (starts
// with "=") using a JS template literal for the system prompt instead of a
// JSON-escaped string. Use this if pasting the plain-JSON version into the
// HTTP Request node's Body field breaks ("not valid JSON") — template
// literals hold real newlines natively, so there's nothing to mis-escape.
//
// To use: in the HTTP Request node, click the expression toggle (the small
// "fx") on the Body field itself, then paste this file's contents in.

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

const promptMd = fs.readFileSync(path.join(root, "prompts", "analysis.md"), "utf8");
const schema = JSON.parse(fs.readFileSync(path.join(root, "prompts", "analysis.schema.json"), "utf8"));

const match = promptMd.match(/## System prompt\s*\n```\n([\s\S]*?)\n```/);
if (!match) {
  console.error("Could not find the system prompt code block in prompts/analysis.md");
  process.exit(1);
}
// Escape characters that would break a JS template literal: backticks and
// `${` sequences. The prompt uses backticks for inline-code formatting
// (e.g. `format`), so this genuinely matters here, not just in theory.
const systemPrompt = match[1].replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

const expression = `={{ JSON.stringify({
  model: "gpt-4o",
  temperature: 0,
  messages: [
    { role: "system", content: \`${systemPrompt}\` },
    { role: "user", content: JSON.stringify($json) }
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "analysis_response",
      strict: true,
      schema: ${JSON.stringify(schema)}
    }
  }
}) }}`;

const outPath = path.join(root, "n8n", "http-request-body-expression.txt");
fs.writeFileSync(outPath, expression + "\n");
console.log("Wrote", outPath);
