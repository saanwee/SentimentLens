// n8n Code node #3 ("normalizer"). Plain-JS port of src/lib/normalize.ts —
// keep the two in sync by hand; normalize.ts is the source of truth and has
// the test suite (npm test). n8n Code nodes don't run TypeScript, hence the
// separate file rather than importing it directly.
//
// Expects the incoming item to have `json.body.text` (raw transcript) and
// `json.body.fileName` — the Webhook node nests the actual POST body under
// `.body`. Outputs `json.format` and `json.turns` for the next node.

const INVISIBLE_CHARS = /[‎​ ]/g;

function stripInvisibleChars(text) {
  return text.replace(INVISIBLE_CHARS, "");
}

const BRACKETED_TIMESTAMP = /^[[(][^\]\)]{1,40}[\])]\s*[-–—]?\s*(?=[A-Za-z])/;

// Real WhatsApp exports write DATE first, THEN time (Android:
// "31/08/2026, 17:12 - Name:", iOS: "[31/08/26, 5:12:34 PM] Name:") — not
// time-then-date. Call transcripts go the other way, a bare elapsed or
// wall-clock time with no date at all ("00:14 Agent:", "10:02 AM Agent:").
// Bare (unbracketed) timestamps need to accept both orders.
// Elapsed hh:mm:ss timestamps from ASR/diarization tools sometimes carry a
// decimal fraction of a second ("00:00:14.320") — optional, harmless for
// every other shape since it only applies after an explicit seconds group.
const DATE_PART = "\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}";
const TIME_PART = "\\d{1,2}[:.]\\d{2}(?::\\d{2}(?:[.,]\\d{1,3})?)?(?:\\s?[apAP][mM])?";
const BARE_TIMESTAMP = new RegExp(
  `^(?:${DATE_PART}\\s*,?\\s*${TIME_PART}|${TIME_PART}(?:\\s*,?\\s*${DATE_PART})?)\\s*[-–—]?\\s*(?=[A-Za-z])`
);

function splitLeadingTimestamp(line) {
  const match = line.match(BRACKETED_TIMESTAMP) || line.match(BARE_TIMESTAMP);
  if (!match) return { time: null, rest: line };
  const time = match[0].replace(/\s*[-–—]?\s*$/, "").trim();
  return { time, rest: line.slice(match[0].length) };
}

// A WhatsApp-style export pairs a date and a time, in either order (vs. a
// call transcript's single elapsed/wall-clock time with no date).
const WHATSAPP_TIMESTAMP_SHAPE = new RegExp(
  `(?:${DATE_PART}.{0,6}${TIME_PART})|(?:${TIME_PART}.{0,10}${DATE_PART})`
);
const SPEAKER_LINE = /^([A-Za-z][A-Za-z0-9 .,'_-]{0,50}?):\s?(.*)$/;

// Some call-transcript/diarization tools (Otter, Zoom) put the timestamp
// *after* the name instead of before it — "Agent (00:14): ..." or
// "Alex Chen [00:14:32]: ...". Call-transcript only; parseWhatsapp never
// uses this.
const TRAILING_TIME_SPEAKER_LINE = /^([A-Za-z][A-Za-z0-9 .,'_-]{0,50}?)\s*[[(]([^\]\)]{1,20})[\])]:\s?(.*)$/;

function matchCallTranscriptLine(line) {
  const { time, rest } = splitLeadingTimestamp(line);
  const leading = rest.match(SPEAKER_LINE);
  if (leading) return { speakerLabel: leading[1].trim(), time, text: leading[2].trim() };

  const trailing = line.match(TRAILING_TIME_SPEAKER_LINE);
  if (trailing) return { speakerLabel: trailing[1].trim(), time: trailing[2].trim(), text: trailing[3].trim() };

  return null;
}

const WHATSAPP_SYSTEM_LINE =
  /messages and calls are end-to-end encrypted|created group|added you|added .+ to the group|changed the subject|changed this group'?s icon|changed their phone number|security code changed|you deleted this message|this message was deleted|<media omitted>|missed voice call|missed video call/i;

const DISCOURSE_MARKERS = new Set([
  "okay", "ok", "okay.", "ok.", "right", "right.", "sure", "sure.",
  "alright", "alright.", "yeah", "yeah.", "yes", "yes.", "hmm", "hmm.",
  "mm-hmm", "mm-hmm.", "i see", "i see.", "got it", "got it.",
]);

function isDiscourseMarker(text) {
  return DISCOURSE_MARKERS.has(text.trim().toLowerCase());
}

function detectFormat(lines) {
  const speakerLabels = new Set();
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

    const trailing = line.match(TRAILING_TIME_SPEAKER_LINE);
    if (trailing) {
      speakerLineCount++;
      speakerLabels.add(trailing[1].trim().toLowerCase());
    }
  }

  if (whatsappShapedCount >= 2) return "whatsapp";
  if (speakerLineCount >= 2 && speakerLabels.size >= 2) return "call_transcript";
  return "unknown";
}

function parseWhatsapp(lines) {
  const turns = [];
  for (const line of lines) {
    if (WHATSAPP_SYSTEM_LINE.test(line)) continue;
    const { time, rest } = splitLeadingTimestamp(line);
    const match = rest.match(SPEAKER_LINE);
    if (time && match) {
      // A speaker line with nothing after the colon ("Rohan Mehta:") is a
      // captured-but-blank turn — drop it outright rather than create a
      // phantom zero-content sentence.
      const text = match[2].trim();
      if (text) turns.push({ speakerLabel: match[1].trim(), time, text });
      continue;
    }
    const prev = turns[turns.length - 1];
    if (prev) prev.text = `${prev.text} ${line}`.trim();
  }
  return mergeWhatsappBursts(turns);
}

function whatsappMinutes(time) {
  const match = time.match(/(\d{1,2}):(\d{2})\s*([apAP][mM])?/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3] ? match[3].toLowerCase() : undefined;
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function mergeWhatsappBursts(turns) {
  const merged = [];
  for (const turn of turns) {
    const prev = merged[merged.length - 1];
    const prevMinutes = prev && prev.time ? whatsappMinutes(prev.time) : null;
    const curMinutes = turn.time ? whatsappMinutes(turn.time) : null;
    const withinBurstWindow = prevMinutes !== null && curMinutes !== null && Math.abs(curMinutes - prevMinutes) <= 2;
    if (prev && prev.speakerLabel === turn.speakerLabel && withinBurstWindow) {
      prev.text = `${prev.text} ${turn.text}`.trim();
    } else {
      merged.push({ ...turn });
    }
  }
  return merged;
}

function parseCallTranscript(lines) {
  const rawTurns = [];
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
    const prev = rawTurns[rawTurns.length - 1];
    if (prev) prev.text = `${prev.text} ${line}`.trim();
  }
  return mergeDiscourseMarkers(splitIntoSentences(rawTurns));
}

function mergeDiscourseMarkers(turns) {
  const merged = [];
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

const SENTENCE_BOUNDARY = /(?<=[.?!])\s+(?=[A-Z])/;

function splitIntoSentences(turns) {
  const out = [];
  for (const turn of turns) {
    const parts = turn.text.split(SENTENCE_BOUNDARY).map((s) => s.trim()).filter(Boolean);
    if (parts.length <= 1) {
      out.push(turn);
    } else {
      for (const text of parts) out.push({ ...turn, text });
    }
  }
  return out;
}

function normalizeConversation(raw) {
  const cleaned = stripInvisibleChars(raw).normalize("NFC");
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const format = detectFormat(lines);
  if (format === "whatsapp") return { format, turns: parseWhatsapp(lines) };
  if (format === "call_transcript") return { format, turns: parseCallTranscript(lines) };
  return { format: "unknown", turns: [] };
}

// --- n8n entry point ---
const input = $input.first().json.body;
const result = normalizeConversation(input.text);
return [{ json: { fileName: input.fileName, format: result.format, turns: result.turns } }];
