import type { SampleFile } from "./types";
import { CALL_TRANSCRIPT_PLAIN, CALL_TRANSCRIPT_TIMESTAMPED, WHATSAPP_HINGLISH } from "./sampleTranscripts";

export const SAMPLES: SampleFile[] = [
  {
    title: "English transcript",
    note: "Call log, timestamped",
    fileName: "support-call-2026-08-14.txt",
    meta: "6 KB · 14 turns · timestamps",
    text: CALL_TRANSCRIPT_TIMESTAMPED,
  },
  {
    title: "English transcript",
    note: "No timestamps",
    fileName: "chat-export-plain.txt",
    meta: "5 KB · 14 turns · no timestamps",
    text: CALL_TRANSCRIPT_PLAIN,
  },
  {
    title: "Hinglish WhatsApp chat",
    note: "Mixed script, timestamped",
    fileName: "WhatsApp Chat with Rohan M.txt",
    meta: "12 KB · 35 turns · timestamps",
    text: WHATSAPP_HINGLISH,
  },
];

export const UPLOAD_STAGE_NAMES = [
  "Parsing conversation",
  "Detecting format and language",
  "Analysing sentiment",
  "Computing KPIs",
];
