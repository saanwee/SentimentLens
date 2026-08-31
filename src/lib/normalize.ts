/**
 * Step 3 of the build plan: raw transcript text in, canonical speaker turns
 * out. Pure function — no I/O, no API calls — so it can be tested with
 * `node --test` and pasted as-is into an n8n Code node.
 */

export type DetectedTranscriptFormat = "whatsapp" | "call_transcript" | "unknown";

export interface NormalizedTurn {
  speakerLabel: string;
  time: string | null;
  text: string;
}

export interface NormalizeResult {
  format: DetectedTranscriptFormat;
  turns: NormalizedTurn[];
}

// U+200E LEFT-TO-RIGHT MARK and U+200B ZERO WIDTH SPACE are invisible and
// safe to drop outright. U+202F NARROW NO-BREAK SPACE is what WhatsApp
// exports use between a time and its AM/PM marker.
const INVISIBLE_CHARS = /[\u200e\u200b\u202f]/g;

function stripInvisibleChars(text: string): string {
  return text.replace(INVISIBLE_CHARS, "");
}

// A bracketed/parenthesised leading timestamp can hold *anything* inside —
// AM/PM, dates, seconds — since we don't need to understand its contents,
// only that it's set off from the speaker name that follows.
const BRACKETED_TIMESTAMP = /^[[(][^\]\)]{1,40}[\])]\s*[-–—]?\s*(?=[A-Za-z])/;

// Shared building blocks. Real WhatsApp exports write DATE first, THEN time
// (Android: "31/08/2026, 17:12 - Name:", iOS: "[31/08/26, 5:12:34 PM] Name:")
// — not time-then-date. Call transcripts go the other way, a bare elapsed
// or wall-clock time with no date at all ("00:14 Agent:", "10:02 AM Agent:").
// Bare (unbracketed) timestamps need to accept both orders.
const DATE_PART = String.raw`\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}`;
// Elapsed hh:mm:ss timestamps from ASR/diarization tools sometimes carry a
// decimal fraction of a second ("00:00:14.320") — optional, harmless for
// every other shape since it only applies after an explicit seconds group.
const TIME_PART = String.raw`\d{1,2}[:.]\d{2}(?::\d{2}(?:[.,]\d{1,3})?)?(?:\s?[apAP][mM])?`;

// Without brackets, be explicit about the shape rather than a generic
// character class — a lazy generic match gets fooled by "PM"'s own letters
// looking like a speaker name.
const BARE_TIMESTAMP = new RegExp(
  `^(?:${DATE_PART}\\s*,?\\s*${TIME_PART}|${TIME_PART}(?:\\s*,?\\s*${DATE_PART})?)\\s*[-–—]?\\s*(?=[A-Za-z])`
);

function splitLeadingTimestamp(line: string): { time: string | null; rest: string } {
  const match = line.match(BRACKETED_TIMESTAMP) ?? line.match(BARE_TIMESTAMP);
  if (!match) return { time: null, rest: line };
  const time = match[0].replace(/\s*[-–—]?\s*$/, "").trim();
  return { time, rest: line.slice(match[0].length) };
}

// A WhatsApp-style export specifically pairs a date and a time, in either
// order (vs. a call transcript's single elapsed/wall-clock time with no
// date) — that's the one thing that's genuinely WhatsApp-specific, since
// it's what triggers burst-merging below. Everything else with a
// recognisable "Speaker:" line is treated as a generic call transcript.
const WHATSAPP_TIMESTAMP_SHAPE = new RegExp(
  `(?:${DATE_PART}.{0,6}${TIME_PART})|(?:${TIME_PART}.{0,10}${DATE_PART})`
);

// Generic "Speaker: text" — a short label (letters, digits, spaces, and
// common name punctuation) followed by a colon. Intentionally permissive:
// "Agent:", "Rohan Mehta:", "Speaker 1:", "Dr. Singh:", "SPEAKER_00:" all
// match.
const SPEAKER_LINE = /^([A-Za-z][A-Za-z0-9 .,'_-]{0,50}?):\s?(.*)$/;

// Some call-transcript/diarization tools (Otter, Zoom) put the timestamp
// *after* the name instead of before it — "Agent (00:14): ..." or
// "Alex Chen [00:14:32]: ...". Call-transcript only; WhatsApp never does
// this, so it's not used by parseWhatsapp.
const TRAILING_TIME_SPEAKER_LINE = /^([A-Za-z][A-Za-z0-9 .,'_-]{0,50}?)\s*[[(]([^\]\)]{1,20})[\])]:\s?(.*)$/;

interface MatchedCallLine {
  speakerLabel: string;
  time: string | null;
  text: string;
}

/** Tries the leading-timestamp shape first ("[00:14] Agent: hi", "00:14
 * Agent: hi", plain "Agent: hi"), then the trailing-timestamp shape
 * ("Agent (00:14): hi") — covers both real-world call-transcript
 * speaker-line styles. */
function matchCallTranscriptLine(line: string): MatchedCallLine | null {
  const { time, rest } = splitLeadingTimestamp(line);
  const leading = rest.match(SPEAKER_LINE);
  if (leading) return { speakerLabel: leading[1].trim(), time, text: leading[2].trim() };

  const trailing = line.match(TRAILING_TIME_SPEAKER_LINE);
  if (trailing) return { speakerLabel: trailing[1].trim(), time: trailing[2].trim(), text: trailing[3].trim() };

  return null;
}

// System/service lines WhatsApp inserts into the export that aren't turns.
const WHATSAPP_SYSTEM_LINE =
  /messages and calls are end-to-end encrypted|created group|added you|added .+ to the group|changed the subject|changed this group'?s icon|changed their phone number|security code changed|you deleted this message|this message was deleted|<media omitted>|missed voice call|missed video call/i;

const DISCOURSE_MARKERS = new Set([
  "okay",
  "ok",
  "okay.",
  "ok.",
  "right",
  "right.",
  "sure",
  "sure.",
  "alright",
  "alright.",
  "yeah",
  "yeah.",
  "yes",
  "yes.",
  "hmm",
  "hmm.",
  "mm-hmm",
  "mm-hmm.",
  "i see",
  "i see.",
  "got it",
  "got it.",
]);

function isDiscourseMarker(text: string): boolean {
  return DISCOURSE_MARKERS.has(text.trim().toLowerCase());
}

function detectFormat(lines: string[]): DetectedTranscriptFormat {
  const speakerLabels = new Set<string>();
  let speakerLineCount = 0;
  let whatsappShapedCount = 0;

  for (const line of lines) {
    const { time, rest } = splitLeadingTimestamp(line);
    const leading = rest.match(SPEAKER_LINE);
    if (leading) {
      speakerLineCount++;
      speakerLabels.add(leading[1].trim().toLowerCase());
      if (time && WHATSAPP_TIMESTAMP_SHAPE.test(time)) whatsappShapedCount++;
      continue;
    }

    // Trailing-timestamp shape ("Agent (00:14): ...") is never WhatsApp —
    // only counts toward the call-transcript speaker tally.
    const trailing = line.match(TRAILING_TIME_SPEAKER_LINE);
    if (trailing) {
      speakerLineCount++;
      speakerLabels.add(trailing[1].trim().toLowerCase());
    }
  }

  // WhatsApp's bracketed time+date pairing is already a strong, specific
  // signal on its own — a couple of matching lines are enough even from a
  // single speaker (e.g. two consecutive messages before any reply).
  if (whatsappShapedCount >= 2) return "whatsapp";
  // A bare "Name:" line is a weaker signal (could be a list, a label, a
  // note) — require confirmation from at least two distinct speakers.
  if (speakerLineCount >= 2 && speakerLabels.size >= 2) return "call_transcript";
  return "unknown";
}

function parseWhatsapp(lines: string[]): NormalizedTurn[] {
  const turns: NormalizedTurn[] = [];

  for (const line of lines) {
    if (WHATSAPP_SYSTEM_LINE.test(line)) continue;

    const { time, rest } = splitLeadingTimestamp(line);
    const match = rest.match(SPEAKER_LINE);
    if (time && match) {
      // A speaker line with nothing after the colon ("Rohan Mehta:") is a
      // captured-but-blank turn — a deleted/blank bubble the export still
      // timestamped. Drop it outright rather than create a phantom
      // zero-content sentence the model would have nothing to score.
      const text = match[2].trim();
      if (text) turns.push({ speakerLabel: match[1].trim(), time, text });
      continue;
    }

    // No recognisable timestamp+speaker prefix: a wrapped continuation of
    // the previous bubble.
    const prev = turns[turns.length - 1];
    if (prev) prev.text = `${prev.text} ${line}`.trim();
  }

  return mergeWhatsappBursts(turns);
}

function whatsappMinutes(time: string): number | null {
  const match = time.match(/(\d{1,2}):(\d{2})\s*([apAP][mM])?/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/** Consecutive same-speaker bubbles within 2 minutes of each other are one
 * burst — WhatsApp splits a single thought across several sends. */
function mergeWhatsappBursts(turns: NormalizedTurn[]): NormalizedTurn[] {
  const merged: NormalizedTurn[] = [];

  for (const turn of turns) {
    const prev = merged[merged.length - 1];
    const prevMinutes = prev?.time ? whatsappMinutes(prev.time) : null;
    const curMinutes = turn.time ? whatsappMinutes(turn.time) : null;
    const withinBurstWindow =
      prevMinutes !== null && curMinutes !== null && Math.abs(curMinutes - prevMinutes) <= 2;

    if (prev && prev.speakerLabel === turn.speakerLabel && withinBurstWindow) {
      prev.text = `${prev.text} ${turn.text}`.trim();
    } else {
      merged.push({ ...turn });
    }
  }

  return merged;
}

function parseCallTranscript(lines: string[]): NormalizedTurn[] {
  const rawTurns: NormalizedTurn[] = [];

  for (const line of lines) {
    const matched = matchCallTranscriptLine(line);
    if (matched) {
      // A speaker line with nothing after the colon ("Agent:") is a
      // captured-but-blank turn — drop it outright rather than create a
      // phantom zero-content sentence; don't glue the bare "Agent:" text
      // onto the previous turn either, since that's not real continuation.
      if (matched.text) rawTurns.push(matched);
      continue;
    }

    // No speaker prefix: a wrapped continuation of the previous line.
    const prev = rawTurns[rawTurns.length - 1];
    if (prev) prev.text = `${prev.text} ${line}`.trim();
  }

  // Split first, merge second — merging before splitting is pointless
  // since "Okay." followed by a capitalised sentence is indistinguishable
  // from any other sentence boundary and would just get re-split.
  return mergeDiscourseMarkers(splitIntoSentences(rawTurns));
}

/** A short backchannel turn ("Okay.") immediately followed by more from the
 * *same* speaker is one utterance split by the transcription source. */
function mergeDiscourseMarkers(turns: NormalizedTurn[]): NormalizedTurn[] {
  const merged: NormalizedTurn[] = [];

  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    const next = turns[i + 1];
    if (isDiscourseMarker(turn.text) && next && next.speakerLabel === turn.speakerLabel) {
      turns[i + 1] = { ...next, text: `${turn.text} ${next.text}`.trim() };
      continue;
    }
    merged.push(turn);
  }

  return merged;
}

// Splits after ./?/! followed by whitespace and a capital letter. A
// heuristic, not a full sentence boundary detector — good enough to give
// the model finer-grained units without fighting common abbreviations
// followed by lowercase continuations.
const SENTENCE_BOUNDARY = /(?<=[.?!])\s+(?=[A-Z])/;

function splitIntoSentences(turns: NormalizedTurn[]): NormalizedTurn[] {
  return turns.flatMap((turn) => {
    const parts = turn.text.split(SENTENCE_BOUNDARY).map((s) => s.trim()).filter(Boolean);
    if (parts.length <= 1) return [turn];
    return parts.map((text) => ({ ...turn, text }));
  });
}

export function normalizeConversation(raw: string): NormalizeResult {
  const cleaned = stripInvisibleChars(raw).normalize("NFC");
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const format = detectFormat(lines);
  if (format === "whatsapp") return { format, turns: parseWhatsapp(lines) };
  if (format === "call_transcript") return { format, turns: parseCallTranscript(lines) };
  return { format: "unknown", turns: [] };
}
