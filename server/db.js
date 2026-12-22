import "./quiet.js";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  BEAT_DEFS,
  autoHandle,
  buildClips,
  buildMotion,
  buildPrompt,
  buildScript,
  deriveEpisode,
  emptyChecklist,
  emptyLocks,
  freshBeats,
} from "../shared/generate.js";
import { draftShow, lookFor, suggestLook } from "../shared/wizard.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const dataDir = path.join(root, "data");
export const uploadDir = path.join(dataDir, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, "plotline.db"));
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA busy_timeout = 4000;");

db.exec(`
  create table if not exists series (
    id text primary key,
    name text not null,
    title text not null,
    theme text not null default '',
    is_sample integer not null default 0,
    created_at text not null,
    updated_at text not null
  );
  create table if not exists cast_members (
    id text primary key,
    series_id text not null references series(id) on delete cascade,
    name text not null,
    handle text not null,
    handle_edited integer not null default 0,
    portrait_url text,
    wardrobe text not null default '',
    hairstyle text not null default '',
    visual_details text not null default '',
    voice_tone text not null default 'warm',
    voice_accent text not null default 'General American',
    voice_energy text not null default 'medium',
    voice_pacing text not null default 'measured',
    locked integer not null default 0,
    sort_order integer not null default 0
  );
  create table if not exists episodes (
    id text primary key,
    series_id text not null references series(id) on delete cascade,
    number integer not null,
    title text not null,
    story text not null default '',
    hook text not null default '',
    twist text not null default '',
    cliffhanger text not null default '',
    locks_json text not null,
    assigned_json text not null,
    script_custom integer not null default 0,
    clips_custom integer not null default 0,
    created_at text not null,
    updated_at text not null,
    unique(series_id, number)
  );
  create table if not exists beats (
    id text primary key,
    episode_id text not null references episodes(id) on delete cascade,
    key text not null,
    label text not null,
    time_range text not null,
    sort_order integer not null,
    prompt text not null default '',
    prompt_edited integer not null default 0,
    image_url text,
    checklist_json text not null
  );
  create table if not exists dialogue_lines (
    id text primary key,
    episode_id text not null references episodes(id) on delete cascade,
    sort_order integer not null,
    start_sec real not null,
    end_sec real not null,
    slot integer not null,
    text text not null default '',
    emotion text not null default '',
    dialect_note text not null default '',
    sfx text not null default ''
  );
  create table if not exists clips (
    id text primary key,
    episode_id text not null references episodes(id) on delete cascade,
    sort_order integer not null,
    start_sec real not null,
    end_sec real not null,
    beat_key text not null,
    motion_prompt text not null default '',
    motion_edited integer not null default 0,
    video_url text
  );
  create table if not exists library (
    id text primary key,
    series_id text not null references series(id) on delete cascade,
    url text not null,
    caption text not null default '',
    created_at text not null
  );
`);

function now() {
  return new Date().toISOString();
}

function id() {
  return crypto.randomUUID();
}

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function tx(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already closed */
    }
    throw error;
  }
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function mapCast(row) {
  return {
    id: row.id,
    seriesId: row.series_id,
    name: row.name,
    handle: row.handle,
    handleEdited: !!row.handle_edited,
    portraitUrl: row.portrait_url || null,
    wardrobe: row.wardrobe,
    hairstyle: row.hairstyle,
    visualDetails: row.visual_details,
    voiceTone: row.voice_tone,
    voiceAccent: row.voice_accent,
    voiceEnergy: row.voice_energy,
    voicePacing: row.voice_pacing,
    locked: !!row.locked,
    sortOrder: row.sort_order,
  };
}

function mapBeat(row) {
  return {
    id: row.id,
    episodeId: row.episode_id,
    key: row.key,
    label: row.label,
    timeRange: row.time_range,
    sortOrder: row.sort_order,
    prompt: row.prompt,
    promptEdited: !!row.prompt_edited,
    imageUrl: row.image_url || null,
    checklist: { ...emptyChecklist(), ...parseJson(row.checklist_json, {}) },
  };
}

function mapLine(row) {
  return {
    id: row.id,
    episodeId: row.episode_id,
    sortOrder: row.sort_order,
    startSec: row.start_sec,
    endSec: row.end_sec,
    slot: row.slot,
    text: row.text,
    emotion: row.emotion,
    dialectNote: row.dialect_note,
    sfx: row.sfx,
  };
}

function mapClip(row) {
  return {
    id: row.id,
    episodeId: row.episode_id,
    sortOrder: row.sort_order,
    startSec: row.start_sec,
    endSec: row.end_sec,
    beatKey: row.beat_key,
    motionPrompt: row.motion_prompt,
    motionEdited: !!row.motion_edited,
    videoUrl: row.video_url || null,
  };
}

function mapEpisode(row) {
  const beats = db.prepare("select * from beats where episode_id = ? order by sort_order asc").all(row.id).map(mapBeat);
  const lines = db.prepare("select * from dialogue_lines where episode_id = ? order by sort_order asc").all(row.id).map(mapLine);
  const clips = db.prepare("select * from clips where episode_id = ? order by sort_order asc").all(row.id).map(mapClip);
  const assigned = parseJson(row.assigned_json, [null, null, null]);
  return {
    id: row.id,
    seriesId: row.series_id,
    number: row.number,
    title: row.title,
    story: row.story,
    hook: row.hook,
    twist: row.twist,
    cliffhanger: row.cliffhanger,
    locks: { ...emptyLocks(false), ...parseJson(row.locks_json, {}) },
    assignedIds: [0, 1, 2].map((index) => assigned[index] || null),
    scriptCustom: !!row.script_custom,
    clipsCustom: !!row.clips_custom,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    beats,
    lines,
    clips,
  };
}

export function getStudio() {
  const seriesRows = db.prepare("select * from series order by created_at asc").all();
  const series = seriesRows.map((row) => {
    const cast = db.prepare("select * from cast_members where series_id = ? order by sort_order asc, name asc").all(row.id).map(mapCast);
    const episodes = db
      .prepare("select * from episodes where series_id = ? order by number asc")
      .all(row.id)
      .map(mapEpisode);
    const library = db
      .prepare("select * from library where series_id = ? order by created_at asc")
      .all(row.id)
      .map((item) => ({
        id: item.id,
        seriesId: item.series_id,
        url: item.url,
        caption: item.caption,
        createdAt: item.created_at,
      }));
    return {
      id: row.id,
      name: row.name,
      title: row.title,
      theme: row.theme,
      isSample: !!row.is_sample,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      cast,
      episodes,
      library,
    };
  });
  return { series };
}

export function isEmpty() {
  return db.prepare("select count(*) as count from series").get().count === 0;
}

function requireSeries(seriesId) {
  const row = db.prepare("select * from series where id = ?").get(seriesId);
  if (!row) throw httpError(404, "Series not found.");
  return row;
}

function requireEpisode(episodeId) {
  const row = db.prepare("select * from episodes where id = ?").get(episodeId);
  if (!row) throw httpError(404, "Episode not found.");
  return row;
}

function keptMedia(map, key, fallback) {
  if (key && map.has(key)) return map.get(key) || null;
  return fallback || null;
}

function insertBeats(episodeId, beats, imageMap = new Map()) {
  const insert = db.prepare(
    `insert into beats (id, episode_id, key, label, time_range, sort_order, prompt, prompt_edited, image_url, checklist_json)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  beats.forEach((beat, index) => {
    insert.run(
      beat.id || id(),
      episodeId,
      beat.key,
      beat.label,
      beat.timeRange,
      beat.sortOrder ?? index,
      beat.prompt || "",
      beat.promptEdited ? 1 : 0,
      keptMedia(imageMap, beat.id, beat.imageUrl),
      JSON.stringify({ ...emptyChecklist(), ...(beat.checklist || {}) }),
    );
  });
}

function insertLines(episodeId, lines) {
  const insert = db.prepare(
    `insert into dialogue_lines (id, episode_id, sort_order, start_sec, end_sec, slot, text, emotion, dialect_note, sfx)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  lines.forEach((line, index) => {
    const slot = Number(line.slot);
    if (![1, 2, 3].includes(slot)) throw httpError(400, "Each line must be assigned to @01, @02, or @03.");
    insert.run(
      line.id || id(),
      episodeId,
      line.sortOrder ?? index,
      Number(line.startSec) || 0,
      Number(line.endSec) || 0,
      slot,
      line.text || "",
      line.emotion || "",
      line.dialectNote || "",
      line.sfx || "",
    );
  });
}

function insertClips(episodeId, clips, videoMap = new Map()) {
  const insert = db.prepare(
    `insert into clips (id, episode_id, sort_order, start_sec, end_sec, beat_key, motion_prompt, motion_edited, video_url)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  clips.forEach((clip, index) => {
    insert.run(
      clip.id || id(),
      episodeId,
      clip.sortOrder ?? index,
      Number(clip.startSec) || 0,
      Number(clip.endSec) || 0,
      clip.beatKey || "build",
      clip.motionPrompt || "",
      clip.motionEdited ? 1 : 0,
      keptMedia(videoMap, clip.id, clip.videoUrl),
    );
  });
}

function insertCast(seriesId, member, sortOrder) {
  db.prepare(
    `insert into cast_members (
      id, series_id, name, handle, handle_edited, portrait_url, wardrobe, hairstyle, visual_details,
      voice_tone, voice_accent, voice_energy, voice_pacing, locked, sort_order
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    member.id || id(),
    seriesId,
    member.name,
    member.handle,
    member.handleEdited ? 1 : 0,
    member.portraitUrl || null,
    member.wardrobe || "",
    member.hairstyle || "",
    member.visualDetails || "",
    member.voiceTone || "warm",
    member.voiceAccent || "General American",
    member.voiceEnergy || "medium",
    member.voicePacing || "measured",
    member.locked ? 1 : 0,
    member.sortOrder ?? sortOrder,
  );
}

function materializeEpisode({ series, episode, cast }) {
  const slots = (episode.assignedIds || []).map((castId) => cast.find((member) => member.id === castId) || null);
  const beats = (episode.beats || freshBeats(episode, series, slots)).map((beat, index) => ({
    ...beat,
    id: beat.id || id(),
    sortOrder: index,
    prompt: beat.prompt || buildPrompt({ beat, episode, series, slots }),
    checklist: beat.checklist || emptyChecklist(),
  }));
  const withBeats = { ...episode, beats };
  const derived = deriveEpisode({ ...withBeats, lines: episode.lines || [], clips: episode.clips || [], scriptCustom: episode.scriptCustom }, series, cast);
  const lines = (derived.lines?.length ? derived.lines : buildScript(derived, slots)).map((line, index) => ({
    ...line,
    id: line.id || id(),
    sortOrder: index,
  }));
  const baseClips = episode.clips?.length ? episode.clips : buildClips();
  const clips = baseClips.map((clip, index) => {
    const beat = beats.find((item) => item.key === clip.beatKey) || beats[index];
    return {
      ...clip,
      id: clip.id || id(),
      sortOrder: index,
      motionPrompt: clip.motionPrompt || buildMotion(clip, beat, slots),
    };
  });
  return { ...derived, beats, lines, clips };
}

function writeEpisodeBundle(seriesId, episode) {
  const stamp = now();
  db.prepare(
    `insert into episodes (
      id, series_id, number, title, story, hook, twist, cliffhanger, locks_json, assigned_json,
      script_custom, clips_custom, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    episode.id,
    seriesId,
    episode.number,
    episode.title,
    episode.story || "",
    episode.hook || "",
    episode.twist || "",
    episode.cliffhanger || "",
    JSON.stringify(episode.locks || emptyLocks(false)),
    JSON.stringify(episode.assignedIds || [null, null, null]),
    episode.scriptCustom ? 1 : 0,
    episode.clipsCustom ? 1 : 0,
    episode.createdAt || stamp,
    stamp,
  );
  insertBeats(episode.id, episode.beats);
  insertLines(episode.id, episode.lines);
  insertClips(episode.id, episode.clips);
}

function nextEpisodeNumber(seriesId) {
  const row = db.prepare("select max(number) as max from episodes where series_id = ?").get(seriesId);
  return (row?.max || 0) + 1;
}

const STARTERS = [
  { name: "Lead", voiceTone: "commanding", voiceEnergy: "medium", voicePacing: "measured" },
  { name: "Rival", voiceTone: "warm", voiceEnergy: "medium", voicePacing: "measured" },
  { name: "Wildcard", voiceTone: "breathy", voiceEnergy: "medium", voicePacing: "slow" },
];

export function createSeries(input) {
  const name = String(input.name || "").trim();
  if (!name) throw httpError(400, "Give the series a project name.");
  const number = Number(input.episodeNumber || 1);
  if (!Number.isInteger(number) || number < 1 || number > 999) {
    throw httpError(400, "Episode numbers start at 1.");
  }
  const wizardCast = Array.isArray(input.cast) ? input.cast.slice(0, 3) : [];
  const fromWizard = wizardCast.length === 3;
  return tx(() => {
    const seriesId = id();
    const stamp = now();
    const title = String(input.title || name).trim() || name;
    const premise = String(input.premise || input.theme || "").trim();
    const theme = String(input.theme || premise || "High-Stakes Micro-Drama").trim();
    db.prepare("insert into series (id, name, title, theme, is_sample, created_at, updated_at) values (?, ?, ?, ?, 0, ?, ?)").run(
      seriesId,
      name,
      title,
      theme,
      stamp,
      stamp,
    );
    const source = fromWizard ? wizardCast : STARTERS;
    const cast = source.map((starter, index) => {
      const look = fromWizard
        ? lookFor(starter.look || "", premise, index)
        : null;
      const memberName = String(starter.name || `Character ${index + 1}`).trim() || `Character ${index + 1}`;
      const member = {
        id: id(),
        name: memberName,
        handle: autoHandle(memberName, index + 1),
        handleEdited: false,
        portraitUrl: null,
        wardrobe: String(starter.wardrobe || look?.wardrobe || ""),
        hairstyle: String(starter.hairstyle || look?.hairstyle || ""),
        visualDetails: String(starter.visualDetails || look?.visualDetails || ""),
        voiceTone: starter.voiceTone || look?.voiceTone || "warm",
        voiceAccent: starter.voiceAccent || look?.voiceAccent || "General American",
        voiceEnergy: starter.voiceEnergy || look?.voiceEnergy || "medium",
        voicePacing: starter.voicePacing || look?.voicePacing || "measured",
        locked: fromWizard ? true : false,
        sortOrder: index,
      };
      insertCast(seriesId, member, index);
      return member;
    });
    const series = { id: seriesId, title, theme };
    const drafted = fromWizard ? draftShow({ premise, title, cast }) : null;
    const episodeId = id();
    const draft = {
      id: episodeId,
      number,
      title: String(input.episodeTitle || drafted?.episodeTitle || "Untitled Episode").trim() || "Untitled Episode",
      story: String(input.story || drafted?.story || ""),
      hook: String(input.hook || drafted?.hook || ""),
      twist: String(input.twist || drafted?.twist || ""),
      cliffhanger: String(input.cliffhanger || drafted?.cliffhanger || ""),
      locks: fromWizard ? { ...emptyLocks(false), seriesName: true } : emptyLocks(false),
      assignedIds: cast.map((member) => member.id),
      scriptCustom: false,
      clipsCustom: false,
    };
    const episode = materializeEpisode({ series, episode: draft, cast });
    writeEpisodeBundle(seriesId, episode);
    return { seriesId, episodeId };
  });
}

export function updateSeries(seriesId, patch) {
  requireSeries(seriesId);
  const current = db.prepare("select * from series where id = ?").get(seriesId);
  const name = patch.name !== undefined ? String(patch.name).trim() : current.name;
  const title = patch.title !== undefined ? String(patch.title).trim() : current.title;
  const theme = patch.theme !== undefined ? String(patch.theme) : current.theme;
  if (!name) throw httpError(400, "The project name cannot be empty.");
  if (!title) throw httpError(400, "The series name cannot be empty.");
  db.prepare("update series set name = ?, title = ?, theme = ?, updated_at = ? where id = ?").run(name, title, theme, now(), seriesId);
}

export function deleteSeries(seriesId) {
  requireSeries(seriesId);
  tx(() => {
    db.prepare("delete from series where id = ?").run(seriesId);
  });
}

export function createCast(seriesId, input) {
  requireSeries(seriesId);
  const name = String(input.name || "New Character").trim() || "New Character";
  return tx(() => {
    const sortRow = db.prepare("select coalesce(max(sort_order), -1) as max from cast_members where series_id = ?").get(seriesId);
    const sortOrder = sortRow.max + 1;
    let slot = null;
    if (input.episodeId && input.slot) {
      const episode = requireEpisode(input.episodeId);
      if (episode.series_id !== seriesId) throw httpError(400, "That episode belongs to another series.");
      slot = Number(input.slot);
    }
    const series = db.prepare("select title, theme from series where id = ?").get(seriesId);
    const look = suggestLook({
      premise: `${series?.title || ""} ${series?.theme || ""}`,
      roleIndex: slot ? slot - 1 : sortOrder,
      seed: sortOrder,
    });
    const member = {
      id: id(),
      name,
      handle: autoHandle(name, slot),
      handleEdited: false,
      wardrobe: look.wardrobe,
      hairstyle: look.hairstyle,
      visualDetails: look.visualDetails,
      voiceTone: look.voiceTone,
      voiceAccent: look.voiceAccent,
      voiceEnergy: look.voiceEnergy,
      voicePacing: look.voicePacing,
      locked: false,
      sortOrder,
    };
    insertCast(seriesId, member, sortOrder);
    if (slot && input.episodeId) {
      const episode = db.prepare("select assigned_json from episodes where id = ?").get(input.episodeId);
      const assigned = parseJson(episode.assigned_json, [null, null, null]);
      while (assigned.length < 3) assigned.push(null);
      assigned[slot - 1] = member.id;
      db.prepare("update episodes set assigned_json = ?, updated_at = ? where id = ?").run(JSON.stringify(assigned.slice(0, 3)), now(), input.episodeId);
    }
    return member.id;
  });
}

export function updateCast(castId, patch) {
  const current = db.prepare("select * from cast_members where id = ?").get(castId);
  if (!current) throw httpError(404, "Character not found.");
  const next = {
    name: patch.name !== undefined ? String(patch.name).trim() || current.name : current.name,
    handle: patch.handle !== undefined ? String(patch.handle).trim() || current.handle : current.handle,
    handleEdited: patch.handleEdited !== undefined ? !!patch.handleEdited : !!current.handle_edited,
    wardrobe: patch.wardrobe !== undefined ? String(patch.wardrobe) : current.wardrobe,
    hairstyle: patch.hairstyle !== undefined ? String(patch.hairstyle) : current.hairstyle,
    visualDetails: patch.visualDetails !== undefined ? String(patch.visualDetails) : current.visual_details,
    voiceTone: patch.voiceTone !== undefined ? String(patch.voiceTone) : current.voice_tone,
    voiceAccent: patch.voiceAccent !== undefined ? String(patch.voiceAccent) : current.voice_accent,
    voiceEnergy: patch.voiceEnergy !== undefined ? String(patch.voiceEnergy) : current.voice_energy,
    voicePacing: patch.voicePacing !== undefined ? String(patch.voicePacing) : current.voice_pacing,
    locked: patch.locked !== undefined ? !!patch.locked : !!current.locked,
  };
  db.prepare(
    `update cast_members set name = ?, handle = ?, handle_edited = ?, wardrobe = ?, hairstyle = ?, visual_details = ?,
     voice_tone = ?, voice_accent = ?, voice_energy = ?, voice_pacing = ?, locked = ? where id = ?`,
  ).run(
    next.name,
    next.handle,
    next.handleEdited ? 1 : 0,
    next.wardrobe,
    next.hairstyle,
    next.visualDetails,
    next.voiceTone,
    next.voiceAccent,
    next.voiceEnergy,
    next.voicePacing,
    next.locked ? 1 : 0,
    castId,
  );
  db.prepare("update series set updated_at = ? where id = ?").run(now(), current.series_id);
}

export function deleteCast(castId) {
  const current = db.prepare("select * from cast_members where id = ?").get(castId);
  if (!current) throw httpError(404, "Character not found.");
  tx(() => {
    const episodes = db.prepare("select id, assigned_json from episodes where series_id = ?").all(current.series_id);
    const update = db.prepare("update episodes set assigned_json = ? where id = ?");
    for (const episode of episodes) {
      const assigned = parseJson(episode.assigned_json, [null, null, null]).map((value) => (value === castId ? null : value));
      update.run(JSON.stringify(assigned), episode.id);
    }
    db.prepare("delete from cast_members where id = ?").run(castId);
  });
}

function assertAssignment(seriesId, assignedIds) {
  const ids = (assignedIds || []).slice(0, 3);
  while (ids.length < 3) ids.push(null);
  const cleaned = ids.map((value) => value || null);
  const used = cleaned.filter(Boolean);
  if (new Set(used).size !== used.length) throw httpError(400, "A character can only take one slot in an episode.");
  for (const castId of used) {
    const row = db.prepare("select series_id from cast_members where id = ?").get(castId);
    if (!row || row.series_id !== seriesId) throw httpError(400, "Assign characters from this series only.");
  }
  return cleaned;
}

export function updateEpisode(episodeId, payload) {
  const current = requireEpisode(episodeId);
  const number = payload.number !== undefined ? Number(payload.number) : current.number;
  if (!Number.isInteger(number) || number < 1 || number > 999) throw httpError(400, "Use an episode number from 1 to 999.");
  const clash = db.prepare("select id from episodes where series_id = ? and number = ? and id != ?").get(current.series_id, number, episodeId);
  if (clash) throw httpError(400, `Episode ${number} already exists in this series.`);
  const title = payload.title !== undefined ? String(payload.title).trim() : current.title;
  if (!title) throw httpError(400, "An episode needs a title.");
  const assignedIds = payload.assignedIds ? assertAssignment(current.series_id, payload.assignedIds) : parseJson(current.assigned_json, [null, null, null]);
  return tx(() => {
    db.prepare(
      `update episodes set number = ?, title = ?, story = ?, hook = ?, twist = ?, cliffhanger = ?, locks_json = ?,
       assigned_json = ?, script_custom = ?, clips_custom = ?, updated_at = ? where id = ?`,
    ).run(
      number,
      title,
      payload.story !== undefined ? String(payload.story) : current.story,
      payload.hook !== undefined ? String(payload.hook) : current.hook,
      payload.twist !== undefined ? String(payload.twist) : current.twist,
      payload.cliffhanger !== undefined ? String(payload.cliffhanger) : current.cliffhanger,
      JSON.stringify(payload.locks || parseJson(current.locks_json, emptyLocks(false))),
      JSON.stringify(assignedIds),
      payload.scriptCustom !== undefined ? (payload.scriptCustom ? 1 : 0) : current.script_custom,
      payload.clipsCustom !== undefined ? (payload.clipsCustom ? 1 : 0) : current.clips_custom,
      now(),
      episodeId,
    );
    if (Array.isArray(payload.beats)) {
      const old = db.prepare("select id, image_url from beats where episode_id = ?").all(episodeId);
      const imageMap = new Map(old.map((row) => [row.id, row.image_url]));
      db.prepare("delete from beats where episode_id = ?").run(episodeId);
      insertBeats(episodeId, payload.beats, imageMap);
    }
    if (Array.isArray(payload.lines)) {
      db.prepare("delete from dialogue_lines where episode_id = ?").run(episodeId);
      insertLines(episodeId, payload.lines);
    }
    if (Array.isArray(payload.clips)) {
      const old = db.prepare("select id, video_url from clips where episode_id = ?").all(episodeId);
      const videoMap = new Map(old.map((row) => [row.id, row.video_url]));
      db.prepare("delete from clips where episode_id = ?").run(episodeId);
      insertClips(episodeId, payload.clips, videoMap);
    }
    db.prepare("update series set updated_at = ? where id = ?").run(now(), current.series_id);
  });
}

export function createEpisode(seriesId, input = {}) {
  const seriesRow = requireSeries(seriesId);
  return tx(() => {
    const cast = db.prepare("select * from cast_members where series_id = ? order by sort_order asc").all(seriesId).map(mapCast);
    const episodes = db.prepare("select id, number, assigned_json from episodes where series_id = ? order by number asc").all(seriesId);
    const number = input.number ? Number(input.number) : nextEpisodeNumber(seriesId);
    if (!Number.isInteger(number) || number < 1 || number > 999) throw httpError(400, "Use an episode number from 1 to 999.");
    if (episodes.some((episode) => episode.number === number)) throw httpError(400, `Episode ${number} already exists in this series.`);
    const previous = episodes[episodes.length - 1];
    const assignedIds = previous ? parseJson(previous.assigned_json, [null, null, null]) : cast.slice(0, 3).map((member) => member.id);
    const series = { id: seriesId, title: seriesRow.title, theme: seriesRow.theme };
    const bible = { seriesName: false, theme: false };
    const lockRows = db.prepare("select locks_json from episodes where series_id = ?").all(seriesId);
    for (const row of lockRows) {
      const locks = parseJson(row.locks_json, {});
      bible.seriesName = bible.seriesName || !!locks.seriesName;
      bible.theme = bible.theme || !!locks.theme;
    }
    const draft = {
      id: id(),
      number,
      title: String(input.title || "Untitled Episode").trim() || "Untitled Episode",
      story: "",
      hook: "",
      twist: "",
      cliffhanger: "",
      locks: { ...emptyLocks(false), ...bible },
      assignedIds,
      scriptCustom: false,
      clipsCustom: false,
    };
    const episode = materializeEpisode({ series, episode: draft, cast });
    writeEpisodeBundle(seriesId, episode);
    db.prepare("update series set updated_at = ? where id = ?").run(now(), seriesId);
    return episode.id;
  });
}

export function duplicateEpisode(episodeId) {
  const source = requireEpisode(episodeId);
  return tx(() => {
    const number = nextEpisodeNumber(source.series_id);
    const copyId = id();
    const stamp = now();
    db.prepare(
      `insert into episodes (
        id, series_id, number, title, story, hook, twist, cliffhanger, locks_json, assigned_json,
        script_custom, clips_custom, created_at, updated_at
      ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      copyId,
      source.series_id,
      number,
      `${source.title} (Copy)`,
      source.story,
      source.hook,
      source.twist,
      source.cliffhanger,
      source.locks_json,
      source.assigned_json,
      source.script_custom,
      source.clips_custom,
      stamp,
      stamp,
    );
    const beats = db.prepare("select * from beats where episode_id = ? order by sort_order").all(episodeId);
    const lines = db.prepare("select * from dialogue_lines where episode_id = ? order by sort_order").all(episodeId);
    const clips = db.prepare("select * from clips where episode_id = ? order by sort_order").all(episodeId);
    insertBeats(
      copyId,
      beats.map((beat) => ({
        id: id(),
        key: beat.key,
        label: beat.label,
        timeRange: beat.time_range,
        sortOrder: beat.sort_order,
        prompt: beat.prompt,
        promptEdited: !!beat.prompt_edited,
        imageUrl: beat.image_url,
        checklist: parseJson(beat.checklist_json, {}),
      })),
    );
    insertLines(
      copyId,
      lines.map((line) => ({
        id: id(),
        sortOrder: line.sort_order,
        startSec: line.start_sec,
        endSec: line.end_sec,
        slot: line.slot,
        text: line.text,
        emotion: line.emotion,
        dialectNote: line.dialect_note,
        sfx: line.sfx,
      })),
    );
    insertClips(
      copyId,
      clips.map((clip) => ({
        id: id(),
        sortOrder: clip.sort_order,
        startSec: clip.start_sec,
        endSec: clip.end_sec,
        beatKey: clip.beat_key,
        motionPrompt: clip.motion_prompt,
        motionEdited: !!clip.motion_edited,
        videoUrl: clip.video_url,
      })),
    );
    db.prepare("update series set updated_at = ? where id = ?").run(stamp, source.series_id);
    return copyId;
  });
}

export function deleteEpisode(episodeId) {
  const current = requireEpisode(episodeId);
  tx(() => {
    db.prepare("delete from episodes where id = ?").run(episodeId);
    db.prepare("update series set updated_at = ? where id = ?").run(now(), current.series_id);
  });
}

function safeUnlink(url) {
  if (!url || !url.startsWith("/uploads/")) return;
  const filename = path.basename(url);
  const full = path.join(uploadDir, filename);
  if (full.startsWith(uploadDir)) fs.rmSync(full, { force: true });
}

function unlinkIfUnused(url) {
  if (!url || !url.startsWith("/uploads/")) return;
  const used = db
    .prepare(
      `select 1 as ok from beats where image_url = ?
       union all select 1 from clips where video_url = ?
       union all select 1 from cast_members where portrait_url = ?
       union all select 1 from library where url = ?`,
    )
    .get(url, url, url, url);
  if (!used) safeUnlink(url);
}

export function readBeat(beatId) {
  const row = db.prepare("select id, prompt, image_url from beats where id = ?").get(beatId);
  if (!row) throw httpError(404, "Scene beat not found.");
  return row;
}

export function writeBeatPrompt(beatId, prompt) {
  readBeat(beatId);
  db.prepare("update beats set prompt = ?, prompt_edited = 1 where id = ?").run(String(prompt || ""), beatId);
}

export function setMedia({ kind, ownerId, url }) {
  return tx(() => {
    if (kind === "portrait") {
      const row = db.prepare("select portrait_url from cast_members where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Character not found.");
      db.prepare("update cast_members set portrait_url = ? where id = ?").run(url, ownerId);
      if (row.portrait_url && row.portrait_url !== url) unlinkIfUnused(row.portrait_url);
      return;
    }
    if (kind === "beat") {
      const row = db.prepare("select image_url from beats where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Scene beat not found.");
      db.prepare("update beats set image_url = ? where id = ?").run(url, ownerId);
      if (row.image_url && row.image_url !== url) unlinkIfUnused(row.image_url);
      return;
    }
    if (kind === "clip") {
      const row = db.prepare("select video_url from clips where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Clip not found.");
      db.prepare("update clips set video_url = ? where id = ?").run(url, ownerId);
      if (row.video_url && row.video_url !== url) unlinkIfUnused(row.video_url);
      return;
    }
    if (kind === "library") {
      const series = requireSeries(ownerId);
      const itemId = id();
      db.prepare("insert into library (id, series_id, url, caption, created_at) values (?, ?, ?, ?, ?)").run(itemId, series.id, url, "", now());
      return itemId;
    }
    throw httpError(400, "Unknown upload kind.");
  });
}

export function clearMedia({ kind, ownerId }) {
  tx(() => {
    if (kind === "portrait") {
      const row = db.prepare("select portrait_url from cast_members where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Character not found.");
      db.prepare("update cast_members set portrait_url = null where id = ?").run(ownerId);
      unlinkIfUnused(row.portrait_url);
      return;
    }
    if (kind === "beat") {
      const row = db.prepare("select image_url from beats where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Scene beat not found.");
      db.prepare("update beats set image_url = null where id = ?").run(ownerId);
      unlinkIfUnused(row.image_url);
      return;
    }
    if (kind === "clip") {
      const row = db.prepare("select video_url from clips where id = ?").get(ownerId);
      if (!row) throw httpError(404, "Clip not found.");
      db.prepare("update clips set video_url = null where id = ?").run(ownerId);
      unlinkIfUnused(row.video_url);
      return;
    }
    throw httpError(400, "Unknown media kind.");
  });
}

export function updateLibrary(itemId, caption) {
  const row = db.prepare("select id from library where id = ?").get(itemId);
  if (!row) throw httpError(404, "Library still not found.");
  db.prepare("update library set caption = ? where id = ?").run(String(caption || ""), itemId);
}

export function deleteLibrary(itemId) {
  const row = db.prepare("select * from library where id = ?").get(itemId);
  if (!row) throw httpError(404, "Library still not found.");
  db.prepare("delete from library where id = ?").run(itemId);
  unlinkIfUnused(row.url);
}

export function attachLibraryToBeat(itemId, beatId) {
  const item = db.prepare("select * from library where id = ?").get(itemId);
  const beat = db.prepare("select id from beats where id = ?").get(beatId);
  if (!item || !beat) throw httpError(404, "Could not attach that still.");
  db.prepare("update beats set image_url = ? where id = ?").run(item.url, beatId);
}

export { db, id, now, BEAT_DEFS };
