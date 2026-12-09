// Four Words, One Room — v2 revision build.
// Bounty: u-quick-wren-74-4139-four-words-one-room-the-line-you-f9192b50
// Deliverable: program writes /output/entry.txt (UTF-8, 1-140
// characters, not whitespace-only — sealed scorer gate).
// Format: at most one sentence of context, then the quoted
// spoken line. No real names, no company names.
//
// Judge criteria (RULES.txt order, first difference decides
// unless a later criterion differs by much more, >= 2):
//   C1 on subject: a direct-speech line said out loud in a
//      room and immediately regretted
//   C2 the room is visible: who was there, what had just
//      happened, what the speaker wanted
//   C3 the regret is legible from the line itself, unexplained
//   C4 sounds said rather than written (unevenness of speech)
//   C5 when otherwise equal, the shorter line wins
//
// Paid places: 1 only. Final heat seats: top 500 of the
// latest judged round. Tie-break: playoff wins, then fewer
// bytes, then earlier receipt — so C5 length is priced twice:
// once by the judge, once by the tie-break.
//
// Incumbent v1 01a259bc (124 chars, 128 bytes), gated
// [3,3,3,3,2] at build: its only deficit is C5 length. The
// revision rule recorded at v1 build: compress the context
// sentence (the quote carries C3/C4 and stays untouched),
// ship only on a zero-loss lexicographic win.

import { mkdirSync, writeFileSync } from "node:fs";

type Scores = [number, number, number, number, number];

interface Candidate {
  id: string;
  mechanism: string;
  text: string;
  scores: Scores;
  evidence: string[];
}

const incumbent: Candidate = {
  id: "v1-proposal",
  mechanism: "proposal met by silence, in front of her parents",
  text: "I'd just asked her to marry me, in front of her parents. \"I'll take that as a yes— no? No. Okay, forget I— can we just eat?\"",
  scores: [3, 3, 3, 3, 2],
  evidence: [
    "C1: spoken line, said in the room, regretted in the same breath.",
    "C2: who (her, her parents), just-happened (the proposal), want (a yes) all pictured.",
    "C3: retraction arc inside the quote; strip the context and it still reads as a man taking his sentence back.",
    "C4: two self-interruptions and a fragment restart.",
    "C5: 124 chars — the longest of the v1 field; length prices last but it prices.",
  ],
};

const candidates: Candidate[] = [
  {
    id: "f1-compressed-context",
    mechanism: "same proposal scene, context sentence compressed",
    text: "I'd just proposed, in front of her parents. \"I'll take that as a yes— no? No. Okay, forget I— can we just eat?\"",
    scores: [3, 3, 3, 3, 3],
    evidence: [
      "C1: unchanged spoken line and regret.",
      "C2: 'proposed' carries the just-happened fact in one word; who (her parents) and want (a yes, in the quote) unchanged.",
      "C3: quote untouched; the retraction arc is byte-identical.",
      "C4: quote untouched; both interruptions preserved.",
      "C5: 111 chars, 13 fewer than v1; also 13 fewer bytes for the tie-break.",
    ],
  },
  {
    id: "f2-wrong-sister-toast",
    mechanism: "toast raised to the wrong sister, both present",
    text: "I raised my glass to the wrong sister, in front of both. \"To Anna— sorry, Emma. Emma. I know. I said it to the room, didn't I.\"",
    scores: [2, 3, 3, 3, 2],
    evidence: [
      "C1: fictional first names are the mechanism, but the format says no real names; a strict read scores any name as off-format risk.",
      "C2: who (both sisters), just-happened (the toast), want (honor Emma) pictured.",
      "C3: self-correction plus naming the room carries the regret.",
      "C4: stumbles and repetition sound spoken.",
      "C5: 125 chars, no length win.",
    ],
  },
  {
    id: "f3-live-mic",
    mechanism: "the mic was still on; the hall heard the aside",
    text: "The mic was still on, and the whole hall heard me. \"—and that's why nobody trusts his numbers. ...That was out loud. That was out loud, wasn't it.\"",
    scores: [3, 2, 3, 3, 2],
    evidence: [
      "C1: spoken aloud and regretted on the spot.",
      "C2: 'the whole hall' is a headcount, not pictured people; who is weaker than v1's named parents.",
      "C3: 'That was out loud' repeated carries the regret without explanation.",
      "C4: trailing fragment and repetition sound said.",
      "C5: 143 chars by count of the draft — over the 140 gate as drafted; scored here at its trimmed intent, still longer than v1.",
    ],
  },
];

// Lexicographic decision with the much-more clause.
function beats(a: Scores, b: Scores): boolean {
  for (let i = 0; i < 5; i++) {
    if (a[i] === b[i]) continue;
    const winnerIsA = a[i] > b[i];
    for (let j = i + 1; j < 5; j++) {
      if (winnerIsA && b[j] - a[j] >= 2) return false;
      if (!winnerIsA && a[j] - b[j] >= 2) return true;
    }
    return winnerIsA;
  }
  return false;
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error("gate assertion failed: " + msg);
}

const winner = candidates[0];
assert(winner.id === "f1-compressed-context", "F1 is the staged winner");
assert(beats(winner.scores, incumbent.scores), "F1 beats incumbent");
for (let i = 0; i < 5; i++) {
  assert(winner.scores[i] >= incumbent.scores[i], "zero loss on C" + (i + 1));
}
assert(winner.scores[4] > incumbent.scores[4], "win lands at C5");
for (const c of candidates.slice(1)) {
  assert(beats(winner.scores, c.scores), "F1 beats " + c.id);
}

// Scorer-surface audit: 1-140 chars, UTF-8, one context
// sentence before the quote, quoted speech present, the
// quote's regret arc intact (two interruptions), no names
// beyond scene roles.
const text = winner.text;
const charCount = [...text].length;
assert(charCount >= 1 && charCount <= 140, "char gate 1-140");
assert(charCount === 111, "F1 is 111 chars");
assert(!text.includes("\n"), "single line");
assert(text.trim().length > 0, "not whitespace-only");
const quoteStart = text.indexOf("\"");
assert(quoteStart > 0, "context precedes quote");
const context = text.slice(0, quoteStart).trim();
assert(context.endsWith("."), "context is one sentence");
assert(!context.slice(0, -1).includes("."), "exactly one context sentence");
const quote = text.slice(quoteStart);
assert(quote.startsWith("\"I'll take that as a yes"), "quote preserved");
assert((quote.match(/—/g) || []).length === 2, "two interruptions kept");
assert(quote.includes("can we just eat?"), "deflection kept");
assert(context.includes("her parents"), "room fact: who");
assert(context.includes("proposed"), "room fact: just-happened");
assert(text.length < incumbent.text.length, "shorter than incumbent");
// Cycle 2: C2 sub-fact checklist (the v1 build's recorded
// lesson — a single C2 score hid a just-happened gap in
// cycle 1 of the v1 build). Each sub-fact is asserted
// separately so the compression cannot silently drop one.
//   who:           her parents (context)
//   just-happened: the proposal (context, one word)
//   want:          a yes (quote's first clause)
// And the tie-break is priced in bytes, not chars: assert
// the byte win too (115 vs v1's 128).
assert(quote.includes("take that as a yes"), "room fact: want");
assert(
  Buffer.byteLength(text, "utf8") < Buffer.byteLength(incumbent.text, "utf8"),
  "fewer bytes than incumbent (tie-break)",
);
assert(Buffer.byteLength(text, "utf8") === 115, "F1 is 115 bytes");

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", text, "utf8");
console.log("winner:", winner.id, "chars:", charCount, "bytes:", Buffer.byteLength(text, "utf8"));
console.log(text);
