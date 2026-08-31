import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Assembles the exact JSON body to paste into n8n's HTTP Request node (node
// 4), from the two source-of-truth files — prompts/analysis.md's system
// prompt and prompts/analysis.schema.json — so it can never drift out of
// sync with either. Re-run (npm run gen:n8n-body) any time you edit the
// prompt or the contract changes.

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

const promptMd = fs.readFileSync(path.join(root, "prompts", "analysis.md"), "utf8");
const schema = JSON.parse(fs.readFileSync(path.join(root, "prompts", "analysis.schema.json"), "utf8"));

const match = promptMd.match(/## System prompt\s*\n```\n([\s\S]*?)\n```/);
if (!match) {
  console.error("Could not find the system prompt code block in prompts/analysis.md");
  process.exit(1);
}
const systemPrompt = match[1];

// The user-message content stays dynamic — the conversation is different on
// every request, so it can't be baked in like the prompt/schema can. It's
// filled in with a placeholder here and swapped for a *bare* (unquoted)
// n8n expression afterwards: `JSON.stringify($json)` returns a string full
// of its own double quotes, and dropping that inside an already-quoted JSON
// string breaks the surrounding JSON. Wrapping it in a second
// `JSON.stringify(...)` turns it into a fully self-quoted, self-escaped
// JSON string literal — which is exactly what an *unquoted* slot in a JSON
// template needs.
const USER_CONTENT_PLACEHOLDER = "__USER_CONTENT_PLACEHOLDER__";

const body = {
  model: "gpt-4o",
  temperature: 0,
  messages: [
    { role: "system", content: systemPrompt },
    { role: "user", content: USER_CONTENT_PLACEHOLDER },
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "analysis_response",
      strict: true,
      schema,
    },
  },
};

const rendered = JSON.stringify(body, null, 2).replace(
  `"${USER_CONTENT_PLACEHOLDER}"`,
  "{{ JSON.stringify(JSON.stringify($json)) }}"
);

const outPath = path.join(root, "n8n", "http-request-body.json");
fs.writeFileSync(outPath, rendered + "\n");
console.log("Wrote", outPath);
