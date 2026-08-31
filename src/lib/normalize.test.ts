import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeConversation } from "./normalize.ts";

test("detects an unrecognised format and returns no turns", () => {
  const result = normalizeConversation("just some notes\nwith no speaker turns at all\nnothing here");
  assert.equal(result.format, "unknown");
  assert.deepEqual(result.turns, []);
});

test("parses a whatsapp export, stripping invisible chars and system lines", () => {
  const raw = [
    "[10:02 PM, 31/08/2026] Rohan" + "\u200e" + ": Hi, my internet is down.",
    "Messages and calls are end-to-end encrypted.",
    "[10:03 PM, 31/08/2026] Priya: Sorry to hear that, let me check.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.turns.length, 2);
  assert.equal(result.turns[0].speakerLabel, "Rohan");
  assert.equal(result.turns[0].text, "Hi, my internet is down.");
  assert.equal(result.turns[1].speakerLabel, "Priya");
});

test("merges a wrapped whatsapp continuation line into the previous bubble", () => {
  const raw = [
    "[10:02, 31/08/2026] Rohan: Hi, my internet is down.",
    "It has been like this for two days now.",
    "[10:03, 31/08/2026] Priya: I'm sorry to hear that.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.turns[0].text, "Hi, my internet is down. It has been like this for two days now.");
});

test("merges same-speaker whatsapp bursts sent within two minutes", () => {
  const raw = [
    "[10:12, 31/08/2026] Priya: I have booked a field engineer for today.",
    "[10:13, 31/08/2026] Priya: You'll get an SMS in five minutes.",
    "[10:20, 31/08/2026] Rohan: Okay, thanks.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 2);
  assert.equal(result.turns[0].text, "I have booked a field engineer for today. You'll get an SMS in five minutes.");
});

test("parses a real Android WhatsApp export (bare date, time - Name:)", () => {
  const raw = [
    "31/08/2026, 17:12 - Rohan Mehta: Hi, my internet is down.",
    "31/08/2026, 17:13 - Priya S.: Sorry to hear that, let me check.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.turns.length, 2);
  assert.equal(result.turns[0].speakerLabel, "Rohan Mehta");
});

test("parses a real Android WhatsApp export (12h lowercase pm, no seconds)", () => {
  const raw = [
    "31/08/2026, 5:12 pm - Rohan Mehta: Hi, my internet is down.",
    "31/08/2026, 5:13 pm - Priya S.: Sorry to hear that, let me check.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.turns.length, 2);
});

test("parses a real iOS WhatsApp export (bracketed, date-then-time, with seconds)", () => {
  const raw = [
    "[31/08/26, 5:12:34 PM] Rohan Mehta: Hi, my internet is down.",
    "[31/08/26, 5:13:01 PM] Priya S.: Sorry to hear that, let me check.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.turns.length, 2);
});

test("does not merge same-speaker whatsapp bubbles more than two minutes apart", () => {
  const raw = [
    "[10:12, 31/08/2026] Priya: I have booked a field engineer for today.",
    "[10:20, 31/08/2026] Priya: Following up on that.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 2);
});

test("parses a timestamped call transcript", () => {
  const raw = ["00:14 Caller: My package never arrived.", "00:20 Agent: I'm sorry, let me check."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.format, "call_transcript");
  assert.equal(result.turns[0].speakerLabel, "Caller");
  assert.equal(result.turns[0].time, "00:14");
  assert.equal(result.turns[1].speakerLabel, "Agent");
});

test("parses a call transcript with no timestamps", () => {
  const raw = ["Caller: My package never arrived.", "Agent: I'm sorry, let me check."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.format, "call_transcript");
  assert.equal(result.turns[0].time, null);
});

test("splits a multi-sentence call transcript turn into separate turns", () => {
  const raw = [
    "Caller: This is ridiculous. I've called three times already.",
    "Agent: I understand. Let me pull up your account.",
  ].join("\n");

  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 4);
  assert.equal(result.turns[0].text, "This is ridiculous.");
  assert.equal(result.turns[1].text, "I've called three times already.");
});

test("merges a discourse-marker turn into the next turn from the same speaker", () => {
  const raw = ["Agent: Okay.", "Agent: Let me check that for you.", "Caller: Thanks."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 2);
  assert.equal(result.turns[0].text, "Okay. Let me check that for you.");
  assert.equal(result.turns[1].text, "Thanks.");
});

test("parses a call transcript with the timestamp after the name (Otter/Zoom style)", () => {
  const raw = ["Agent (00:14): My package never arrived.", "Caller [00:18:32]: I'm sorry, let me check."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.format, "call_transcript");
  assert.equal(result.turns[0].speakerLabel, "Agent");
  assert.equal(result.turns[0].time, "00:14");
  assert.equal(result.turns[1].time, "00:18:32");
});

test("parses a call transcript with decimal-second (ASR) timestamps", () => {
  const raw = ["00:00:14.320 Caller: My package never arrived.", "00:00:18.500 Agent: I'm sorry, let me check."].join(
    "\n"
  );
  const result = normalizeConversation(raw);
  assert.equal(result.format, "call_transcript");
  assert.equal(result.turns[0].time, "00:00:14.320");
});

test("parses SPEAKER_00-style diarization labels", () => {
  const raw = ["SPEAKER_00: My package never arrived.", "SPEAKER_01: I'm sorry, let me check."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.format, "call_transcript");
  assert.equal(result.turns[0].speakerLabel, "SPEAKER_00");
});

test("drops a speaker line with nothing after the colon instead of creating an empty turn", () => {
  const raw = ["Agent: Hello, thank you for calling.", "Agent:", "Caller: Hi, my internet is down."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 2);
  assert.ok(result.turns.every((t) => t.text.length > 0));
});

test("drops a whatsapp bubble with nothing after the colon instead of creating an empty turn", () => {
  const raw = [
    "31/08/2026, 10:00 - Rohan: Hi",
    "31/08/2026, 10:01 - Rohan:",
    "31/08/2026, 10:02 - Priya: Hello",
  ].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 2);
  assert.ok(result.turns.every((t) => t.text.length > 0));
});

test("keeps a bracketed marker as real turn content, e.g. [inaudible]", () => {
  const raw = ["Agent: Hello, thank you for calling.", "Agent: [inaudible]", "Caller: Hi."].join("\n");
  const result = normalizeConversation(raw);
  assert.equal(result.turns.length, 3);
  assert.equal(result.turns[1].text, "[inaudible]");
});

test("merges a wrapped call-transcript continuation line into the previous turn", () => {
  const raw = ["Caller: I've called three times about this", "and nothing has changed.", "Agent: I understand."].join(
    "\n"
  );
  const result = normalizeConversation(raw);
  assert.equal(result.turns[0].text, "I've called three times about this and nothing has changed.");
});
