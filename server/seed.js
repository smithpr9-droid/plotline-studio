import {
  BEAT_DEFS,
  buildMotion,
  buildPrompt,
  buildScript,
  emptyChecklist,
  emptyLocks,
} from "../shared/generate.js";
import { db, id, isEmpty, now } from "./db.js";

const SERIES_ID = "ser_sample";
const EP_ENVELOPE = "ep_envelope";
const EP_TOAST = "ep_toast";

const CAST = [
  {
    id: "cast_amara",
    name: "Amara",
    handle: "@01_amara",
    portraitUrl: "/seed/amara.png",
    wardrobe: "Black silk blazer, gold hoop earrings, fine gold necklace, champagne manicure.",
    hairstyle: "Sculpted curls with volume at the crown. Keep the same gold hoop in every frame.",
    visualDetails: "Deep brown skin, defined brows, calm unblinking gaze, a small beauty mark above the left lip.",
    voiceTone: "commanding",
    voiceAccent: "General American",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  {
    id: "cast_david",
    name: "David",
    handle: "@02_david",
    portraitUrl: "/seed/david.png",
    wardrobe: "Charcoal crew-neck, no tie, a discreet steel watch on the left wrist.",
    hairstyle: "Short dark hair, neat, with light stubble. Never a beard.",
    visualDetails: "Warm olive skin, worried eyes, clean jawline, a faint scar through the left eyebrow.",
    voiceTone: "warm",
    voiceAccent: "General American",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  {
    id: "cast_elena",
    name: "Elena",
    handle: "@03_elena",
    portraitUrl: "/seed/elena.png",
    wardrobe: "Ivory column gown, small diamond studs, no other jewelry.",
    hairstyle: "Long dark waves, center part, tucked behind one ear.",
    visualDetails: "Light brown skin, wide expressive eyes. When she is lying she touches her collarbone.",
    voiceTone: "breathy",
    voiceAccent: "General American",
    voiceEnergy: "medium",
    voicePacing: "slow",
  },
];

const ENVELOPE_LINES = [
  { startSec: 0, endSec: 3, slot: 1, text: "You think you know everything about me?", emotion: "icy, almost smiling", dialectNote: "General American. Crisp consonants.", sfx: "low string swell under gala murmur" },
  { startSec: 5, endSec: 8, slot: 2, text: "We need to talk.", emotion: "urgent, hushed", dialectNote: "Drop the volume. Stay close to her.", sfx: "glass clink, muffled chatter" },
  { startSec: 12, endSec: 15, slot: 1, text: "Not here.", emotion: "warning", dialectNote: "Short. No smile in the voice.", sfx: "envelope paper" },
  { startSec: 15, endSec: 19, slot: 3, text: "The letter reveals the truth about Father.", emotion: "shaken", dialectNote: "Father — soft and familial, not formal.", sfx: "dramatic sting" },
  { startSec: 22, endSec: 26, slot: 2, text: "Then the empire was never ours.", emotion: "breaking", dialectNote: "Let the last word fall.", sfx: "rain against tall windows" },
  { startSec: 27, endSec: 30, slot: 1, text: "Drop the weapon, or she dies!", emotion: "lethal calm", dialectNote: "No shout. The threat is quiet.", sfx: "a gasp, music cuts" },
];

const CHECKS = [
  { face: true, wardrobe: true, hair: true, lighting: true, props: false },
  { face: true, wardrobe: true, hair: false, lighting: true, props: false },
  { face: true, wardrobe: true, hair: true, lighting: false, props: true },
  { face: true, wardrobe: false, hair: true, lighting: true, props: false },
  { face: true, wardrobe: true, hair: true, lighting: true, props: true },
];

const IMAGES = {
  hook: "/seed/hook.jpg",
  build: "/seed/build.jpg",
  twist: "/seed/twist.jpg",
  climax: "/seed/climax.jpg",
  cliffhanger: "/seed/cliff.jpg",
};

function insertSample() {
  const stamp = now();
  const series = { id: SERIES_ID, title: "Love & Betrayal", theme: "High-Stakes Family Drama" };
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      "insert into series (id, name, title, theme, is_sample, created_at, updated_at) values (?, ?, ?, ?, 1, ?, ?)",
    ).run(SERIES_ID, "Sample Drama — Demo Project", series.title, series.theme, stamp, stamp);

    const insertCast = db.prepare(
      `insert into cast_members (
        id, series_id, name, handle, handle_edited, portrait_url, wardrobe, hairstyle, visual_details,
        voice_tone, voice_accent, voice_energy, voice_pacing, locked, sort_order
      ) values (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    );
    CAST.forEach((member, index) => {
      insertCast.run(
        member.id,
        SERIES_ID,
        member.name,
        member.handle,
        member.portraitUrl,
        member.wardrobe,
        member.hairstyle,
        member.visualDetails,
        member.voiceTone,
        member.voiceAccent,
        member.voiceEnergy,
        member.voicePacing,
        index,
      );
    });

    const slots = CAST.map((member) => ({
      id: member.id,
      name: member.name,
      handle: member.handle,
      wardrobe: member.wardrobe,
      hairstyle: member.hairstyle,
      visualDetails: member.visualDetails,
    }));

    const envelope = {
      id: EP_ENVELOPE,
      number: 4,
      title: "The Envelope",
      story: "A family secret threatens to unravel the empire.\nAn unexpected envelope arrives at the gala.",
      hook: "(0-3s) You think you know everything about me?",
      twist: "(15s) The letter reveals the truth about Father.",
      cliffhanger: "(27-30s) Drop the weapon, or she dies!",
    };
    const toast = {
      id: EP_TOAST,
      number: 5,
      title: "The Toast",
      story: "A midnight toast turns into a public confession.\nThe youngest heir stands, glass shaking.",
      hook: "(0-3s) Do not drink that.",
      twist: "(15s) The will was signed the night he died.",
      cliffhanger: "(27-30s) Then tell them what you did.",
    };

    const insertEpisode = db.prepare(
      `insert into episodes (
        id, series_id, number, title, story, hook, twist, cliffhanger, locks_json, assigned_json,
        script_custom, clips_custom, created_at, updated_at
      ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const assigned = JSON.stringify(CAST.map((member) => member.id));
    insertEpisode.run(envelope.id, SERIES_ID, envelope.number, envelope.title, envelope.story, envelope.hook, envelope.twist, envelope.cliffhanger, JSON.stringify(emptyLocks(true)), assigned, 1, 1, stamp, stamp);
    const toastLocks = { ...emptyLocks(false), seriesName: true, theme: true };
    insertEpisode.run(toast.id, SERIES_ID, toast.number, toast.title, toast.story, toast.hook, toast.twist, toast.cliffhanger, JSON.stringify(toastLocks), assigned, 0, 0, stamp, stamp);

    const insertBeat = db.prepare(
      `insert into beats (id, episode_id, key, label, time_range, sort_order, prompt, prompt_edited, image_url, checklist_json)
       values (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    );
    const insertLine = db.prepare(
      `insert into dialogue_lines (id, episode_id, sort_order, start_sec, end_sec, slot, text, emotion, dialect_note, sfx)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertClip = db.prepare(
      `insert into clips (id, episode_id, sort_order, start_sec, end_sec, beat_key, motion_prompt, motion_edited, video_url)
       values (?, ?, ?, ?, ?, ?, ?, 0, null)`,
    );

    for (const episode of [envelope, toast]) {
      const beats = BEAT_DEFS.map((beat, index) => {
        const record = { key: beat.key, label: beat.label, timeRange: beat.timeRange, sortOrder: index };
        return { ...record, prompt: buildPrompt({ beat: record, episode, series, slots }) };
      });
      beats.forEach((beat, index) => {
        insertBeat.run(
          id(),
          episode.id,
          beat.key,
          beat.label,
          beat.timeRange,
          index,
          beat.prompt,
          episode.id === EP_ENVELOPE ? IMAGES[beat.key] : null,
          JSON.stringify(episode.id === EP_ENVELOPE ? { ...emptyChecklist(), ...CHECKS[index] } : emptyChecklist()),
        );
      });
      const lines = episode.id === EP_ENVELOPE ? ENVELOPE_LINES : buildScript(episode, slots);
      lines.forEach((line, index) => {
        insertLine.run(id(), episode.id, index, line.startSec, line.endSec, line.slot, line.text, line.emotion, line.dialectNote, line.sfx);
      });
      BEAT_DEFS.forEach((beat, index) => {
        const clip = { beatKey: beat.key, startSec: beat.start, endSec: beat.end };
        const motion = buildMotion(clip, beats[index], slots);
        insertClip.run(id(), episode.id, index, beat.start, beat.end, beat.key, motion);
      });
    }

    const insertLibrary = db.prepare("insert into library (id, series_id, url, caption, created_at) values (?, ?, ?, ?, ?)");
    [
      ["/seed/hook.jpg", "Hallway approach — hook still"],
      ["/seed/build.jpg", "Hallway return — build still"],
      ["/seed/twist.jpg", "The envelope — twist still"],
      ["/seed/climax.jpg", "Elena's gasp — climax still"],
      ["/seed/cliff.jpg", "Freeze-frame — cliffhanger still"],
    ].forEach(([url, caption]) => insertLibrary.run(id(), SERIES_ID, url, caption, stamp));

    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw error;
  }
}

export function seedIfEmpty() {
  if (!isEmpty()) return false;
  insertSample();
  return true;
}
