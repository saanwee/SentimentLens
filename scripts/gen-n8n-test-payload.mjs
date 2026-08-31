import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WHATSAPP_HINGLISH } from "../src/lib/sampleTranscripts.ts";

// A ready-to-curl test payload for the n8n webhook, so `x-api-secret` +
// `-d @file` testing doesn't require hand-escaping a multi-line transcript
// into a shell string.

const here = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(here, "..", "n8n", "test-payload.json");

const payload = { text: WHATSAPP_HINGLISH, fileName: "WhatsApp Chat with Rohan M.txt" };
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log("Wrote", outPath);
