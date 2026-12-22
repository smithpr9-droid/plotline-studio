import assert from "node:assert/strict";
import { deriveEpisode, draftUnlocked, emptyLocks, stripTime } from "../shared/generate.js";

const cast = [
  { id: "a", name: "Amara", handle: "@01_amara", wardrobe: "black blazer", hairstyle: "curls", visualDetails: "gold hoops" },
  { id: "b", name: "David", handle: "@02_david", wardrobe: "charcoal crew-neck", hairstyle: "short", visualDetails: "stubble" },
  { id: "c", name: "Elena", handle: "@03_elena", wardrobe: "ivory gown", hairstyle: "waves", visualDetails: "diamond studs" },
];

assert.equal(stripTime("(0-3s) You think you know everything about me?"), "You think you know everything about me?");
assert.equal(stripTime("(15s) The letter reveals the truth about Father."), "The letter reveals the truth about Father.");
assert.equal(stripTime("(27-30s) Drop the weapon, or she dies!"), "Drop the weapon, or she dies!");

const current = {
  seriesTitle: "Love & Betrayal",
  theme: "High-Stakes Family Drama",
  episodeTitle: "The Envelope",
  story: "KEEP STORY",
  hook: "KEEP HOOK",
  twist: "OLD TWIST",
  cliffhanger: "OLD CLIFF",
};
const locks = { ...emptyLocks(true), twist: false, cliffhanger: false };
const draft = draftUnlocked({ current, locks, cast, seed: 0 });
assert.equal(draft.seriesTitle, "Love & Betrayal");
assert.equal(draft.theme, "High-Stakes Family Drama");
assert.equal(draft.episodeTitle, "The Envelope");
assert.equal(draft.story, "KEEP STORY");
assert.equal(draft.hook, "KEEP HOOK");
assert.notEqual(draft.twist, "OLD TWIST");
assert.notEqual(draft.cliffhanger, "OLD CLIFF");

const allLocked = draftUnlocked({ current, locks: emptyLocks(true), cast, seed: 3 });
assert.equal(allLocked.unchanged, true);
assert.equal(allLocked.story, "KEEP STORY");

const episode = {
  id: "ep",
  number: 4,
  title: "The Envelope",
  story: "A family secret threatens to unravel the empire.\nAn unexpected envelope arrives at the gala.",
  hook: "(0-3s) You think you know everything about me?",
  twist: "(15s) The letter reveals the truth about Father.",
  cliffhanger: "(27-30s) Drop the weapon, or she dies!",
  assignedIds: ["a", "b", "c"],
  scriptCustom: false,
  beats: [
    { id: "b1", key: "hook", label: "Hook", timeRange: "0–3s", prompt: "STALE", promptEdited: false },
    { id: "b2", key: "twist", label: "Twist", timeRange: "15–18s", prompt: "HAND", promptEdited: true },
  ],
  lines: [],
  clips: [{ id: "c1", beatKey: "hook", startSec: 0, endSec: 3, motionPrompt: "", motionEdited: false }],
};
const derived = deriveEpisode(episode, { title: "Love & Betrayal", theme: "High-Stakes Family Drama" }, cast);
assert.match(derived.beats[0].prompt, /@01_amara/);
assert.match(derived.beats[0].prompt, /black blazer/);
assert.equal(derived.beats[1].prompt, "HAND");
assert.match(derived.clips[0].motionPrompt, /9:16/);
assert.equal(derived.lines.length, 6);
assert.match(derived.lines[0].text, /everything about me/);
assert.match(derived.lines[3].text, /Father/);
assert.match(derived.lines[5].text, /weapon/);
assert.equal(derived.scriptCustom, false);

const custom = deriveEpisode({ ...derived, scriptCustom: true, lines: [{ id: "keep", text: "Leave it.", startSec: 0, endSec: 2, slot: 1, emotion: "", dialectNote: "", sfx: "" }] }, { title: "Love & Betrayal", theme: "Family" }, cast);
assert.equal(custom.lines[0].text, "Leave it.");

console.log("generate checks passed");
