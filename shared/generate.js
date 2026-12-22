/**
 * Pure helpers shared by the API seed and the studio UI.
 * Locked fields are copied through unchanged.
 */

export const BEAT_DEFS = [
  { key: "hook", label: "Hook", timeRange: "0–3s", start: 0, end: 3 },
  { key: "build", label: "Build", timeRange: "3–15s", start: 3, end: 15 },
  { key: "twist", label: "Twist", timeRange: "15–18s", start: 15, end: 18 },
  { key: "climax", label: "Climax", timeRange: "18–27s", start: 18, end: 27 },
  { key: "cliffhanger", label: "Cliffhanger", timeRange: "27–30s", start: 27, end: 30 },
];

const CAMERAS = {
  hook: "Crash-in from a medium close-up to the eyes, 35mm, a breath of handheld. Hold the question. Vertical 9:16, about 3 seconds.",
  build: "Slow lateral drift through the room, then settle over a shoulder. Let the secret enter the frame. Vertical 9:16.",
  twist: "Whip to the object that changes the story, then a lock-off insert. Rack focus onto the reveal. Vertical 9:16.",
  climax: "Steadicam half-circle around the trio. Practical lights flare. No one leaves the frame. Vertical 9:16.",
  cliffhanger: "Snap zoom into a freeze-frame. Hold the last expression. Cut before the answer. Vertical 9:16, final 3 seconds.",
};

const PRESENCE = {
  hook: [0],
  build: [0, 1],
  twist: [0, 1, 2],
  climax: [1, 2],
  cliffhanger: [0, 2],
};

const BRIDGES = [
  ["We need to talk.", "Not here."],
  ["Tell me the truth.", "Not in front of them."],
  ["You should not have come.", "Then look away."],
  ["Say it out loud.", "Smile first."],
];

export const PATTERNS = [
  {
    id: "envelope",
    keywords: ["family", "betrayal", "empire", "envelope", "father", "gala", "heir", "will"],
    seriesTitle: "Love & Betrayal",
    theme: "High-Stakes Family Drama",
    episodeTitle: "The Envelope",
    story: "A family secret threatens to unravel the empire.\nAn unexpected envelope arrives at the gala.",
    hook: "(0-3s) You think you know everything about me?",
    twist: "(15s) The letter reveals the truth about Father.",
    cliffhanger: "(27-30s) Drop the weapon, or she dies!",
  },
  {
    id: "toast",
    keywords: ["toast", "confession", "glass", "heir", "midnight"],
    seriesTitle: "Love & Betrayal",
    theme: "High-Stakes Family Drama",
    episodeTitle: "The Toast",
    story: "A midnight toast turns into a public confession.\nThe youngest heir stands, glass shaking.",
    hook: "(0-3s) Do not drink that.",
    twist: "(15s) The will was signed the night he died.",
    cliffhanger: "(27-30s) Then tell them what you did.",
  },
  {
    id: "vow",
    keywords: ["wedding", "vow", "bride", "altar", "romance", "love"],
    seriesTitle: "The Vows We Broke",
    theme: "Wedding-Night Romance Thriller",
    episodeTitle: "The Interrupted Vow",
    story: "{a} reaches the altar with someone else's ring in a closed fist.\n{b} stands up before the question is finished.",
    hook: "(0-3s) Say her name. Say it now.",
    twist: "(15s) The bride already signed the other license.",
    cliffhanger: "(27-30s) Run, or marry me in front of them.",
  },
  {
    id: "twin",
    keywords: ["twin", "double", "mistaken", "mask", "thriller"],
    seriesTitle: "The Other Face",
    theme: "Identity Thriller",
    episodeTitle: "The Wrong Twin",
    story: "{b} swears the woman in the hallway is {a}.\n{c} knows the scar is on the wrong wrist.",
    hook: "(0-3s) That is not my sister.",
    twist: "(15s) The real one has been in the car the whole time.",
    cliffhanger: "(27-30s) Then who did you just let in?",
  },
  {
    id: "rooftop",
    keywords: ["rain", "roof", "goodbye", "farewell", "storm"],
    seriesTitle: "After the Rain",
    theme: "Rooftop Melodrama",
    episodeTitle: "Do Not Look Down",
    story: "Rain pins {a} and {b} on the roof of the building they swore to sell.\n{c} comes up the stairs with the only key.",
    hook: "(0-3s) If you jump, I jump telling the truth.",
    twist: "(15s) The buyer is already in the lobby. It is {c}.",
    cliffhanger: "(27-30s) Give me the key, or we both stay up here.",
  },
  {
    id: "board",
    keywords: ["board", "vote", "company", "dynasty", "shares", "ceo"],
    seriesTitle: "The Holding",
    theme: "Dynasty Power Struggle",
    episodeTitle: "The Twelfth Vote",
    story: "One vote can erase {a}'s name from the company their mother built.\n{b} puts a phone on the table, already recording.",
    hook: "(0-3s) You already counted me out.",
    twist: "(15s) Mother left her shares to the person in this room you fear.",
    cliffhanger: "(27-30s) Open the door. Let them hear you say it.",
  },
  {
    id: "wristband",
    keywords: ["hospital", "child", "secret", "wrist", "baby"],
    seriesTitle: "Visiting Hours",
    theme: "Secret-Child Drama",
    episodeTitle: "The Wristband",
    story: "{c} was never supposed to see the maternity ward.\nThe wristband on the bassinet carries {b}'s last name.",
    hook: "(0-3s) Whose baby is that?",
    twist: "(15s) The chart lists {a} as the mother — and yesterday's date.",
    cliffhanger: "(27-30s) Pick the baby up, or I will.",
  },
  {
    id: "train",
    keywords: ["train", "station", "leave", "platform", "ticket"],
    seriesTitle: "Last Platform",
    theme: "Farewell Thriller",
    episodeTitle: "The 12:04",
    story: "{a} has a ticket out of the city and a bruise they will not explain.\n{b} blocks the carriage door. {c} is already seated.",
    hook: "(0-3s) Miss this train and you miss your alibi.",
    twist: "(15s) {c} bought the ticket in your name an hour ago.",
    cliffhanger: "(27-30s) Stay on the platform and say it to my face.",
  },
];

export function emptyLocks(on = false) {
  return {
    seriesName: on,
    theme: on,
    episodeTitle: on,
    story: on,
    hook: on,
    twist: on,
    cliffhanger: on,
  };
}

export function emptyChecklist() {
  return { face: false, wardrobe: false, hair: false, lighting: false, props: false };
}

export function slugify(name) {
  const slug = String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18);
  return slug || "character";
}

export function autoHandle(name, slot) {
  const slug = slugify(name);
  if (!slot) return `@${slug}`;
  return `@${String(slot).padStart(2, "0")}_${slug}`;
}

export function cleanHandle(raw) {
  let handle = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
  if (!handle.startsWith("@")) handle = `@${handle}`;
  handle = handle.replace(/[^@a-z0-9_]/g, "");
  return handle.slice(0, 24) || "@character";
}

export function stripTime(value) {
  return String(value || "")
    .replace(/^\s*\(?\s*\d+\s*[–-]\s*\d+\s*s\s*\)?\s*/i, "")
    .replace(/^\s*\(?\s*\d+\s*s\s*\)?\s*/i, "")
    .trim();
}

function hashString(value) {
  let h = 0;
  const text = String(value || "");
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function fill(template, slots) {
  const name = (index) => slots[index]?.name || ["Lead", "Rival", "Wildcard"][index];
  return String(template || "")
    .replaceAll("{a}", name(0))
    .replaceAll("{b}", name(1))
    .replaceAll("{c}", name(2));
}

export function draftUnlocked({ current, locks, cast, seed = 0 }) {
  const hay = [current.seriesTitle, current.theme, locks.story ? current.story : "", locks.hook ? current.hook : ""]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const matched = PATTERNS.filter((pattern) => pattern.keywords.some((word) => hay.includes(word)));
  const ordered = matched.length
    ? [...matched, ...PATTERNS.filter((pattern) => !matched.includes(pattern))]
    : PATTERNS;
  const pattern = ordered[Math.abs(seed) % ordered.length];
  const slots = cast || [];
  const next = {
    seriesTitle: current.seriesTitle,
    theme: current.theme,
    episodeTitle: current.episodeTitle,
    story: current.story,
    hook: current.hook,
    twist: current.twist,
    cliffhanger: current.cliffhanger,
  };
  if (!locks.seriesName) next.seriesTitle = fill(pattern.seriesTitle, slots);
  if (!locks.theme) next.theme = fill(pattern.theme, slots);
  if (!locks.episodeTitle) next.episodeTitle = fill(pattern.episodeTitle, slots);
  if (!locks.story) next.story = fill(pattern.story, slots);
  if (!locks.hook) next.hook = fill(pattern.hook, slots);
  if (!locks.twist) next.twist = fill(pattern.twist, slots);
  if (!locks.cliffhanger) next.cliffhanger = fill(pattern.cliffhanger, slots);
  const unchanged = ["seriesTitle", "theme", "episodeTitle", "story", "hook", "twist", "cliffhanger"].every(
    (key) => next[key] === current[key],
  );
  return { ...next, patternId: pattern.id, unchanged };
}

function beatSentence(episode, key) {
  if (key === "hook") return stripTime(episode.hook);
  if (key === "twist") return stripTime(episode.twist);
  if (key === "cliffhanger") return stripTime(episode.cliffhanger);
  const lines = String(episode.story || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (key === "build") return lines[0] || "The pressure builds in one room, with no cutaway.";
  return lines[1] || lines[0] || "Everything the audience believed just shifted.";
}

function castLine(member) {
  if (!member) return "";
  const details = [member.wardrobe, member.hairstyle, member.visualDetails].map((part) => String(part || "").trim()).filter(Boolean);
  const look = details.length ? details.join("; ") : "keep the locked face, wardrobe, and hair exactly";
  return `${member.handle} (${member.name}): ${look}`;
}

export function buildPrompt({ beat, episode, series, slots }) {
  const indexes = PRESENCE[beat.key] || [0, 1, 2];
  const present = indexes.map((index) => slots[index]).filter(Boolean);
  const who = present.length
    ? present.map(castLine).join(" | ")
    : "the locked trio, with no extra faces";
  const sentence = beatSentence(episode, beat.key);
  return [
    `Vertical 9:16 cinematic still, luxury micro-drama, ${beat.label} (${beat.timeRange}).`,
    sentence,
    `On camera: ${who}.`,
    `Series: ${series.title || "Untitled series"}. Theme: ${series.theme || "Micro-drama"}.`,
    "Continuity lock: same face, wardrobe, hairstyle, and color grade in every frame. Champagne practical lighting, shallow depth of field, no text, no logos, no watermark.",
  ].join("\n");
}

export function buildMotion(clip, beat, slots) {
  const camera = CAMERAS[clip.beatKey] || CAMERAS.build;
  const who = (slots || []).filter(Boolean).map((member) => member.handle).join(", ");
  const firstLine = String(beat?.prompt || "").split("\n")[0] || `${beat?.label || "Scene"} still`;
  return `${camera}\nCharacters in frame: ${who || "the locked trio"}.\nHonor this still: ${firstLine}`;
}

export function buildScript(episode, slots) {
  const hook = stripTime(episode.hook) || "Open on the line that stops the scroll.";
  const twist = stripTime(episode.twist) || "Say the fact that changes the story.";
  const cliff = stripTime(episode.cliffhanger) || "Cut before the answer.";
  const bridge = BRIDGES[hashString(`${episode.title}|${episode.number}`) % BRIDGES.length];
  const nameB = slots[1]?.name;
  const reaction = nameB ? `${nameB} was never going to inherit it.` : "Then none of this was ever ours.";
  return [
    { startSec: 0, endSec: 3, slot: 1, text: hook, emotion: "direct, close to the lens", dialectNote: "Crisp consonants. No warm-up.", sfx: "low string swell" },
    { startSec: 5, endSec: 8, slot: 2, text: bridge[0], emotion: "hushed, urgent", dialectNote: "Drop the volume. Stay close.", sfx: "room tone, glass clink" },
    { startSec: 12, endSec: 15, slot: 1, text: bridge[1], emotion: "warning", dialectNote: "Short. No smile in the voice.", sfx: "cloth rustle" },
    { startSec: 15, endSec: 19, slot: 3, text: twist, emotion: "shaken", dialectNote: "Keep the locked accent. Land the noun.", sfx: "dramatic sting" },
    { startSec: 22, endSec: 26, slot: 2, text: reaction, emotion: "breaking", dialectNote: "Let the last word fall.", sfx: "rain on glass" },
    { startSec: 27, endSec: 30, slot: 1, text: cliff, emotion: "lethal calm", dialectNote: "No shout. The threat is quiet.", sfx: "a gasp, then silence" },
  ];
}

export function buildClips() {
  return BEAT_DEFS.map((beat, index) => ({
    sortOrder: index,
    startSec: beat.start,
    endSec: beat.end,
    beatKey: beat.key,
    motionPrompt: "",
    motionEdited: false,
  }));
}

export function freshBeats(episode, series, slots) {
  return BEAT_DEFS.map((beat, index) => {
    const record = {
      key: beat.key,
      label: beat.label,
      timeRange: beat.timeRange,
      sortOrder: index,
      promptEdited: false,
      checklist: emptyChecklist(),
    };
    return { ...record, prompt: buildPrompt({ beat: record, episode, series, slots }) };
  });
}

/**
 * Refresh derived prompts, motion, and (when the script is still automatic) dialogue.
 * Manually edited prompts, motion lines, and custom scripts are preserved.
 */
export function deriveEpisode(episode, series, cast) {
  const slots = (episode.assignedIds || []).map((memberId) => (cast || []).find((member) => member.id === memberId) || null);
  let changed = false;
  const beats = (episode.beats || []).map((beat) => {
    if (beat.promptEdited) return beat;
    const prompt = buildPrompt({ beat, episode, series, slots });
    if (prompt === beat.prompt) return beat;
    changed = true;
    return { ...beat, prompt };
  });
  let next = changed ? { ...episode, beats } : episode;

  let clipsChanged = false;
  const clips = (episode.clips || []).map((clip) => {
    if (clip.motionEdited) return clip;
    const beat = beats.find((item) => item.key === clip.beatKey) || null;
    const motionPrompt = buildMotion(clip, beat, slots);
    if (motionPrompt === clip.motionPrompt) return clip;
    clipsChanged = true;
    return { ...clip, motionPrompt };
  });
  if (clipsChanged) {
    changed = true;
    next = { ...next, clips };
  }

  if (!episode.scriptCustom) {
    const fresh = buildScript(next, slots);
    const lines = fresh.map((line, index) => ({
      id: episode.lines[index]?.id || "",
      episodeId: episode.id,
      sortOrder: index,
      ...line,
    }));
    const signature = (list) =>
      JSON.stringify(list.map((line) => [line.startSec, line.endSec, line.slot, line.text, line.emotion, line.dialectNote, line.sfx]));
    if (signature(lines) !== signature(episode.lines || [])) {
      changed = true;
      next = { ...next, lines };
    }
  }

  return changed ? next : episode;
}

export function episodeContentKey(episode) {
  return JSON.stringify({
    title: episode.title,
    story: episode.story,
    hook: episode.hook,
    twist: episode.twist,
    cliffhanger: episode.cliffhanger,
    assignedIds: episode.assignedIds,
  });
}
