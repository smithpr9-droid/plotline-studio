import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { autoHandle, buildClips, buildScript, cleanHandle, deriveEpisode, draftUnlocked } from "./lib/engine";
import type { CastMember, Clip, DialogueLine, Episode, ModalState, Route, Series, TabId } from "./types";

type EpisodePatch = Partial<
  Pick<
    Episode,
    | "number"
    | "title"
    | "story"
    | "hook"
    | "twist"
    | "cliffhanger"
    | "locks"
    | "assignedIds"
    | "scriptCustom"
    | "clipsCustom"
    | "beats"
    | "lines"
    | "clips"
  >
>;

type CastPatch = Partial<
  Pick<
    CastMember,
    | "name"
    | "handle"
    | "wardrobe"
    | "hairstyle"
    | "visualDetails"
    | "voiceTone"
    | "voiceAccent"
    | "voiceEnergy"
    | "voicePacing"
    | "locked"
  >
>;

type Toast = { id: string; message: string };

type StudioContextValue = {
  ready: boolean;
  error: string | null;
  series: Series[];
  route: Route;
  saveState: "saved" | "saving" | "error";
  toasts: Toast[];
  studyOpen: boolean;
  setStudyOpen: (open: boolean) => void;
  modal: ModalState;
  setModal: (modal: ModalState) => void;
  activeSeries: Series | null;
  activeEpisode: Episode | null;
  focusedSeries: Series | null;
  go: (path: string) => void;
  openTab: (tab: TabId) => void;
  openEpisode: (seriesId: string, episodeId: string, tab?: TabId) => void;
  toast: (message: string) => void;
  updateSeries: (id: string, patch: Partial<Pick<Series, "name" | "title" | "theme">>) => void;
  updateEpisode: (id: string, patch: EpisodePatch) => void;
  updateCast: (id: string, patch: CastPatch) => void;
  repairEpisodeTitle: (id: string) => void;
  repairSeriesField: (id: string, field: "name" | "title") => void;
  refreshBeats: (seed: number) => void;
  rebuildScript: () => void;
  rebuildClips: () => void;
  createSeries: (input: {
    name: string;
    title?: string;
    theme?: string;
    premise?: string;
    episodeNumber?: number;
    episodeTitle?: string;
    story?: string;
    hook?: string;
    twist?: string;
    cliffhanger?: string;
    cast?: Array<{
      name: string;
      look?: string;
      wardrobe?: string;
      hairstyle?: string;
      visualDetails?: string;
      voiceTone?: string;
      voiceAccent?: string;
      voiceEnergy?: string;
      voicePacing?: string;
      locked?: boolean;
    }>;
  }) => Promise<void>;
  generateBeatImage: (beatId: string, prompt: string) => Promise<void>;
  deleteSeries: (id: string) => Promise<void>;
  createEpisode: (seriesId: string) => Promise<void>;
  duplicateEpisode: (id: string) => Promise<void>;
  deleteEpisode: (id: string) => Promise<void>;
  createCast: (seriesId: string, input?: { name?: string; episodeId?: string; slot?: number }) => Promise<void>;
  deleteCast: (id: string) => Promise<void>;
  upload: (kind: "portrait" | "beat" | "clip" | "library", ownerId: string, file: File) => Promise<void>;
  clearMedia: (kind: "portrait" | "beat" | "clip", ownerId: string) => Promise<void>;
  attachLibrary: (libraryId: string, beatId: string) => Promise<void>;
  updateLibraryCaption: (id: string, caption: string) => Promise<void>;
  deleteLibrary: (id: string) => Promise<void>;
};

const StudioContext = createContext<StudioContextValue | null>(null);

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "") || "/";
  const match = path.match(/^\/s\/([^/]+)\/e\/([^/]+)\/(cast|stage|scenes|voice|clips|export)$/);
  if (!match) return { view: "home" };
  return {
    view: "workspace",
    seriesId: decodeURIComponent(match[1]),
    episodeId: decodeURIComponent(match[2]),
    tab: match[3] as TabId,
  };
}

function findEpisode(list: Series[], episodeId: string) {
  for (const series of list) {
    const episode = series.episodes.find((item) => item.id === episodeId);
    if (episode) return { series, episode };
  }
  return null;
}

function shareBibleLocks(list: Series[]): { series: Series[]; dirty: string[] } {
  const dirty: string[] = [];
  const series = list.map((item) => {
    const seriesName = item.episodes.some((episode) => episode.locks.seriesName);
    const theme = item.episodes.some((episode) => episode.locks.theme);
    let changed = false;
    const episodes = item.episodes.map((episode) => {
      if (episode.locks.seriesName === seriesName && episode.locks.theme === theme) return episode;
      changed = true;
      dirty.push(episode.id);
      return { ...episode, locks: { ...episode.locks, seriesName, theme } };
    });
    return changed ? { ...item, episodes } : item;
  });
  return { series, dirty };
}

function polish(series: Series, episode: Episode): Episode {
  const derived = deriveEpisode(episode, series, series.cast);
  return {
    ...derived,
    lines: (derived.lines || []).map((line, index) => ({
      ...line,
      id: line.id || crypto.randomUUID(),
      episodeId: episode.id,
      sortOrder: index,
    })),
    clips: (derived.clips || []).map((clip, index) => ({
      ...clip,
      id: clip.id || crypto.randomUUID(),
      episodeId: episode.id,
      sortOrder: index,
    })),
    beats: (derived.beats || []).map((beat, index) => ({
      ...beat,
      episodeId: episode.id,
      sortOrder: index,
    })),
  };
}

function episodePayload(episode: Episode) {
  return {
    number: episode.number,
    title: episode.title,
    story: episode.story,
    hook: episode.hook,
    twist: episode.twist,
    cliffhanger: episode.cliffhanger,
    locks: episode.locks,
    assignedIds: episode.assignedIds,
    scriptCustom: episode.scriptCustom,
    clipsCustom: episode.clipsCustom,
    beats: episode.beats.map((beat) => ({
      id: beat.id,
      key: beat.key,
      label: beat.label,
      timeRange: beat.timeRange,
      sortOrder: beat.sortOrder,
      prompt: beat.prompt,
      promptEdited: beat.promptEdited,
      checklist: beat.checklist,
    })),
    lines: episode.lines,
    clips: episode.clips.map((clip) => ({
      id: clip.id,
      sortOrder: clip.sortOrder,
      startSec: clip.startSec,
      endSec: clip.endSec,
      beatKey: clip.beatKey,
      motionPrompt: clip.motionPrompt,
      motionEdited: clip.motionEdited,
    })),
  };
}

function castPayload(member: CastMember) {
  return {
    name: member.name,
    handle: member.handle,
    handleEdited: member.handleEdited,
    wardrobe: member.wardrobe,
    hairstyle: member.hairstyle,
    visualDetails: member.visualDetails,
    voiceTone: member.voiceTone,
    voiceAccent: member.voiceAccent,
    voiceEnergy: member.voiceEnergy,
    voicePacing: member.voicePacing,
    locked: member.locked,
  };
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [series, setSeries] = useState<Series[]>([]);
  const [ready, setReady] = useState(false);
  const [booted, setBooted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [studyOpen, setStudyOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const seriesRef = useRef<Series[]>([]);
  const timers = useRef(new Map<string, number>());
  const chains = useRef(new Map<string, Promise<void>>());
  const inflight = useRef(0);
  const goodTitles = useRef(new Map<string, string>());
  const goodSeries = useRef(new Map<string, { name: string; title: string }>());

  const toast = (message: string) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, message }].slice(-2));
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 2800);
  };

  const remember = (list: Series[]) => {
    for (const item of list) {
      goodSeries.current.set(item.id, { name: item.name, title: item.title });
      for (const episode of item.episodes) {
        if (episode.title.trim()) goodTitles.current.set(episode.id, episode.title);
      }
    }
  };

  const adopt = (list: Series[]) => {
    const unified = shareBibleLocks(list);
    seriesRef.current = unified.series;
    setSeries(unified.series);
    remember(unified.series);
    for (const id of unified.dirty) schedule(`episode:${id}`);
  };

  const go = (path: string) => {
    const hash = path.startsWith("#") ? path : `#${path}`;
    if (window.location.hash !== hash) window.location.hash = hash;
    setRoute(parseHash(hash));
  };

  const beginSave = () => {
    inflight.current += 1;
    setSaveState("saving");
  };

  const endSave = (ok: boolean) => {
    inflight.current = Math.max(0, inflight.current - 1);
    if (!ok) setSaveState("error");
    else if (inflight.current === 0 && timers.current.size === 0) setSaveState("saved");
  };

  const enqueue = (key: string, task: () => Promise<void>) => {
    const previous = chains.current.get(key) ?? Promise.resolve();
    const next = previous.then(task, task);
    chains.current.set(
      key,
      next.finally(() => {
        if (chains.current.get(key) === next) chains.current.delete(key);
      }),
    );
    return next;
  };

  const persist = async (key: string) => {
    const splitAt = key.indexOf(":");
    const kind = key.slice(0, splitAt);
    const id = key.slice(splitAt + 1);
    beginSave();
    try {
      let guard = 0;
      while (guard < 4) {
        guard += 1;
        if (kind === "series") {
          const current = seriesRef.current.find((item) => item.id === id);
          if (!current || !current.name.trim() || !current.title.trim()) break;
          const payload = { name: current.name, title: current.title, theme: current.theme };
          const stamp = JSON.stringify(payload);
          await api.updateSeries(id, payload);
          goodSeries.current.set(id, { name: current.name, title: current.title });
          const fresh = seriesRef.current.find((item) => item.id === id);
          const nextStamp = fresh ? JSON.stringify({ name: fresh.name, title: fresh.title, theme: fresh.theme }) : stamp;
          if (nextStamp === stamp) break;
        } else if (kind === "cast") {
          const owner = seriesRef.current.find((item) => item.cast.some((member) => member.id === id));
          const member = owner?.cast.find((item) => item.id === id);
          if (!member || !member.name.trim()) break;
          const payload = castPayload(member);
          const stamp = JSON.stringify(payload);
          await api.updateCast(id, payload);
          const freshOwner = seriesRef.current.find((item) => item.cast.some((entry) => entry.id === id));
          const fresh = freshOwner?.cast.find((entry) => entry.id === id);
          if (!fresh || JSON.stringify(castPayload(fresh)) === stamp) break;
        } else if (kind === "episode") {
          const found = findEpisode(seriesRef.current, id);
          if (!found || !found.episode.title.trim() || !Number.isInteger(found.episode.number)) break;
          const payload = episodePayload(found.episode);
          const stamp = JSON.stringify(payload);
          await api.updateEpisode(id, payload);
          if (found.episode.title.trim()) goodTitles.current.set(id, found.episode.title);
          const after = findEpisode(seriesRef.current, id);
          if (!after || JSON.stringify(episodePayload(after.episode)) === stamp) break;
        } else {
          break;
        }
      }
      endSave(true);
    } catch (caught) {
      endSave(false);
      const message = caught instanceof Error ? caught.message : "Save failed.";
      toast(message);
      if (kind === "episode" && /already exists/i.test(message)) {
        const snapshot = await api.studio().catch(() => null);
        if (snapshot && timers.current.size === 0) adopt(snapshot.series);
      }
    }
  };

  const schedule = (key: string, immediate = false) => {
    const existing = timers.current.get(key);
    if (existing) window.clearTimeout(existing);
    setSaveState("saving");
    const run = () => {
      timers.current.delete(key);
      void enqueue(key, () => persist(key));
    };
    if (immediate) run();
    else timers.current.set(key, window.setTimeout(run, 380));
  };

  const commit = (next: Series[], dirty: { series?: string[]; episodes?: string[]; cast?: string[] }, immediate = false) => {
    seriesRef.current = next;
    setSeries(next);
    for (const id of dirty.series || []) schedule(`series:${id}`, immediate);
    for (const id of dirty.episodes || []) schedule(`episode:${id}`, immediate);
    for (const id of dirty.cast || []) schedule(`cast:${id}`, immediate);
  };

  const flushAll = async () => {
    const keys = [...timers.current.keys()];
    for (const key of keys) {
      const timer = timers.current.get(key);
      if (timer) window.clearTimeout(timer);
      timers.current.delete(key);
    }
    await Promise.all(keys.map((key) => enqueue(key, () => persist(key))));
    await Promise.all([...chains.current.values()]);
  };

  useEffect(() => {
    let cancel = false;
    api
      .studio()
      .then((data) => {
        if (cancel) return;
        adopt(data.series);
        setReady(true);
      })
      .catch((caught: Error) => {
        if (!cancel) setError(caught.message);
      });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!window.location.hash || window.location.hash === "#") {
      const sample = seriesRef.current.find((item) => item.isSample) ?? seriesRef.current[0];
      const episode = sample?.episodes[0];
      if (sample && episode) go(`/s/${sample.id}/e/${episode.id}/stage`);
      else go("/home");
    }
    setBooted(true);
  }, [ready]);

  useEffect(() => {
    if (!ready || !booted || route.view !== "workspace") return;
    const owner = seriesRef.current.find((item) => item.id === route.seriesId);
    const episode = owner?.episodes.find((item) => item.id === route.episodeId);
    if (!owner || !episode) go("/home");
  }, [ready, booted, route, series]);

  const activeSeries = route.view === "workspace" ? series.find((item) => item.id === route.seriesId) ?? null : null;
  const activeEpisode = activeSeries && route.view === "workspace" ? activeSeries.episodes.find((item) => item.id === route.episodeId) ?? null : null;
  const focusedSeries = activeSeries ?? series.find((item) => item.isSample) ?? series[0] ?? null;

  useEffect(() => {
    if (activeEpisode && activeSeries) document.title = `Plotline — Ep. ${activeEpisode.number} ${activeEpisode.title}`;
    else document.title = "Plotline — AI Drama Studio";
  }, [activeEpisode, activeSeries]);

  const openEpisode = (seriesId: string, episodeId: string, tab: TabId = "stage") => {
    go(`/s/${encodeURIComponent(seriesId)}/e/${encodeURIComponent(episodeId)}/${tab}`);
  };

  const openTab = (tab: TabId) => {
    if (route.view === "workspace") {
      openEpisode(route.seriesId, route.episodeId, tab);
      return;
    }
    const sample = seriesRef.current.find((item) => item.isSample) ?? seriesRef.current[0];
    const episode = sample?.episodes[0];
    if (sample && episode) openEpisode(sample.id, episode.id, tab);
    else {
      toast("Create a series to enter the studio.");
      setModal({ type: "new-series" });
    }
  };

  const updateSeries = (id: string, patch: Partial<Pick<Series, "name" | "title" | "theme">>) => {
    const next = seriesRef.current.map((item) => {
      if (item.id !== id) return item;
      const updated = { ...item, ...patch };
      return { ...updated, episodes: updated.episodes.map((episode) => polish(updated, episode)) };
    });
    const owner = next.find((item) => item.id === id);
    commit(next, { series: [id], episodes: owner?.episodes.map((episode) => episode.id) || [] });
  };

  const updateEpisode = (episodeId: string, patch: EpisodePatch) => {
    if (patch.title?.trim()) goodTitles.current.set(episodeId, patch.title.trim());
    const before = findEpisode(seriesRef.current, episodeId)?.episode;
    const shareBible = Boolean(
      patch.locks &&
        before &&
        (patch.locks.seriesName !== before.locks.seriesName || patch.locks.theme !== before.locks.theme),
    );
    const next = seriesRef.current.map((item) => {
      if (!item.episodes.some((episode) => episode.id === episodeId)) return item;
      let cast = item.cast;
      if (patch.assignedIds) {
        cast = cast.map((member) => {
          if (member.handleEdited || /^@\d{2}_/.test(member.handle)) return member;
          const slot = patch.assignedIds!.indexOf(member.id);
          if (slot < 0) return member;
          return { ...member, handle: autoHandle(member.name, slot + 1) };
        });
      }
      const drafted = { ...item, cast };
      const episodes = drafted.episodes.map((episode) => {
        if (episode.id === episodeId) return polish(drafted, { ...episode, ...patch });
        if (shareBible && patch.locks) {
          return polish(drafted, {
            ...episode,
            locks: { ...episode.locks, seriesName: patch.locks.seriesName, theme: patch.locks.theme },
          });
        }
        return patch.assignedIds ? polish(drafted, episode) : episode;
      });
      return { ...drafted, episodes };
    });
    const owner = next.find((item) => item.episodes.some((episode) => episode.id === episodeId));
    commit(next, {
      episodes: shareBible || patch.assignedIds ? owner?.episodes.map((episode) => episode.id) || [episodeId] : [episodeId],
      cast: patch.assignedIds ? owner?.cast.map((member) => member.id) || [] : [],
    });
  };

  const updateCast = (castId: string, patch: CastPatch) => {
    const next = seriesRef.current.map((item) => {
      if (!item.cast.some((member) => member.id === castId)) return item;
      const cast = item.cast.map((member) => {
        if (member.id !== castId) return member;
        const merged: CastMember = { ...member, ...patch };
        if (patch.handle !== undefined) {
          merged.handleEdited = true;
          merged.handle = cleanHandle(patch.handle);
        }
        if (patch.name !== undefined && !merged.handleEdited) {
          const numbered = member.handle.match(/^@(\d{2})_/);
          const assigned = item.episodes.map((episode) => episode.assignedIds.indexOf(castId)).find((index) => index >= 0);
          const slot = numbered ? Number(numbered[1]) : assigned !== undefined && assigned >= 0 ? assigned + 1 : null;
          merged.handle = autoHandle(merged.name, slot);
        }
        return merged;
      });
      const drafted = { ...item, cast };
      return { ...drafted, episodes: drafted.episodes.map((episode) => polish(drafted, episode)) };
    });
    const owner = next.find((item) => item.cast.some((member) => member.id === castId));
    commit(next, { cast: [castId], episodes: owner?.episodes.map((episode) => episode.id) || [] });
  };

  const repairEpisodeTitle = (episodeId: string) => {
    const found = findEpisode(seriesRef.current, episodeId);
    if (!found || found.episode.title.trim()) return;
    const good = goodTitles.current.get(episodeId);
    if (good) updateEpisode(episodeId, { title: good });
  };

  const repairSeriesField = (id: string, field: "name" | "title") => {
    const current = seriesRef.current.find((item) => item.id === id);
    const good = goodSeries.current.get(id);
    if (!current || !good || current[field].trim()) return;
    updateSeries(id, { [field]: good[field] });
  };

  const refreshBeats = (seed: number) => {
    if (!activeSeries || !activeEpisode) return;
    const slots = activeEpisode.assignedIds.map((id) => activeSeries.cast.find((member) => member.id === id) || null);
    const draft = draftUnlocked({
      current: {
        seriesTitle: activeSeries.title,
        theme: activeSeries.theme,
        episodeTitle: activeEpisode.title,
        story: activeEpisode.story,
        hook: activeEpisode.hook,
        twist: activeEpisode.twist,
        cliffhanger: activeEpisode.cliffhanger,
      },
      locks: {
        ...activeEpisode.locks,
        seriesName: activeSeries.episodes.some((episode) => episode.locks.seriesName),
        theme: activeSeries.episodes.some((episode) => episode.locks.theme),
      },
      cast: slots,
      seed,
    });
    if (draft.unchanged) {
      toast("Every beat is locked. Unlock a field and refresh again.");
      return;
    }
    const seriesChanged = draft.seriesTitle !== activeSeries.title || draft.theme !== activeSeries.theme;
    if (seriesChanged) updateSeries(activeSeries.id, { title: draft.seriesTitle, theme: draft.theme });
    updateEpisode(activeEpisode.id, {
      title: draft.episodeTitle,
      story: draft.story,
      hook: draft.hook,
      twist: draft.twist,
      cliffhanger: draft.cliffhanger,
    });
    const labels = [
      ["Series name", draft.seriesTitle !== activeSeries.title],
      ["Theme", draft.theme !== activeSeries.theme],
      ["Episode title", draft.episodeTitle !== activeEpisode.title],
      ["Story", draft.story !== activeEpisode.story],
      ["Hook", draft.hook !== activeEpisode.hook],
      ["Plot twist", draft.twist !== activeEpisode.twist],
      ["Cliffhanger", draft.cliffhanger !== activeEpisode.cliffhanger],
    ].filter((entry) => entry[1]);
    toast(labels.length ? `Refreshed ${labels.map((entry) => entry[0]).join(", ")}. Locked fields stayed put.` : "Those beats already matched the draft.");
  };

  const rebuildScript = () => {
    if (!activeSeries || !activeEpisode) return;
    const slots = activeEpisode.assignedIds.map((id) => activeSeries.cast.find((member) => member.id === id) || null);
    const lines: DialogueLine[] = buildScript(activeEpisode, slots).map((line, index) => ({
      ...line,
      id: activeEpisode.lines[index]?.id || crypto.randomUUID(),
      episodeId: activeEpisode.id,
      sortOrder: index,
    }));
    updateEpisode(activeEpisode.id, { lines, scriptCustom: false });
    toast("Script rebuilt from the current beats.");
  };

  const rebuildClips = () => {
    if (!activeEpisode) return;
    const clips: Clip[] = buildClips().map((clip, index) => {
      const previous = activeEpisode.clips.find((item) => item.beatKey === clip.beatKey);
      return {
        id: previous?.id || crypto.randomUUID(),
        episodeId: activeEpisode.id,
        sortOrder: index,
        startSec: clip.startSec,
        endSec: clip.endSec,
        beatKey: clip.beatKey,
        motionPrompt: previous?.motionEdited ? previous.motionPrompt : "",
        motionEdited: previous?.motionEdited || false,
        videoUrl: previous?.videoUrl || null,
      };
    });
    updateEpisode(activeEpisode.id, { clips, clipsCustom: false });
    toast("Clip timeline rebuilt around 30 seconds.");
  };

  const createSeriesAction = async (input: Parameters<StudioContextValue["createSeries"]>[0]) => {
    await flushAll();
    const result = await api.createSeries(input);
    adopt(result.studio.series);
    setModal(null);
    openEpisode(result.seriesId, result.episodeId, "stage");
    toast(input.cast?.length ? "Your show is ready. Episode 1 is written and the cast is locked." : "Fresh series created. You're on Main Stage.");
  };

  const generateBeatImage = async (beatId: string, prompt: string) => {
    await flushAll();
    try {
      const result = await api.generateBeatImage(beatId, prompt);
      adopt(result.studio.series);
      toast("Scene image saved.");
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "Could not generate that image.");
      throw caught;
    }
  };

  const deleteSeriesAction = async (id: string) => {
    await flushAll();
    const result = await api.deleteSeries(id);
    adopt(result.series);
    setModal(null);
    if (route.view === "workspace" && route.seriesId === id) go("/home");
    toast("Series deleted.");
  };

  const createEpisodeAction = async (seriesId: string) => {
    await flushAll();
    const result = await api.createEpisode(seriesId);
    adopt(result.studio.series);
    openEpisode(seriesId, result.episodeId, "stage");
    const created = result.studio.series.find((item) => item.id === seriesId)?.episodes.find((item) => item.id === result.episodeId);
    toast(created ? `Episode ${created.number} created.` : "Episode created.");
  };

  const duplicateEpisodeAction = async (id: string) => {
    await flushAll();
    const result = await api.duplicateEpisode(id);
    adopt(result.studio.series);
    const owner = result.studio.series.find((item) => item.episodes.some((episode) => episode.id === result.episodeId));
    if (owner) openEpisode(owner.id, result.episodeId, route.view === "workspace" ? route.tab : "stage");
    toast("Episode duplicated.");
  };

  const deleteEpisodeAction = async (id: string) => {
    const owner = seriesRef.current.find((item) => item.episodes.some((episode) => episode.id === id));
    await flushAll();
    const result = await api.deleteEpisode(id);
    adopt(result.series);
    setModal(null);
    const updated = result.series.find((item) => item.id === owner?.id);
    const fallback = updated?.episodes[0];
    if (route.view === "workspace" && route.episodeId === id) {
      if (updated && fallback) openEpisode(updated.id, fallback.id, route.tab);
      else go("/home");
    }
    toast("Episode deleted.");
  };

  const createCastAction = async (seriesId: string, input?: { name?: string; episodeId?: string; slot?: number }) => {
    await flushAll();
    const result = await api.createCast(seriesId, input || {});
    const polished = result.studio.series.map((item) => ({ ...item, episodes: item.episodes.map((episode) => polish(item, episode)) }));
    const owner = polished.find((item) => item.id === seriesId);
    commit(polished, { episodes: owner?.episodes.map((episode) => episode.id) || [] });
    toast("Character added to the series library.");
  };

  const deleteCastAction = async (id: string) => {
    await flushAll();
    const result = await api.deleteCast(id);
    const polished = result.series.map((item) => ({ ...item, episodes: item.episodes.map((episode) => polish(item, episode)) }));
    const touched = polished.filter((item) => item.episodes.length);
    commit(polished, { episodes: touched.flatMap((item) => item.episodes.map((episode) => episode.id)) });
    setModal(null);
    toast("Character removed from the series.");
  };

  const uploadAction = async (kind: "portrait" | "beat" | "clip" | "library", ownerId: string, file: File) => {
    await flushAll();
    const result = await api.upload(kind, ownerId, file);
    adopt(result.studio.series);
    toast(kind === "library" ? "Added to the picture library." : "Upload saved.");
  };

  const clearMediaAction = async (kind: "portrait" | "beat" | "clip", ownerId: string) => {
    await flushAll();
    const result = await api.clearMedia(kind, ownerId);
    adopt(result.series);
  };

  const attachLibrary = async (libraryId: string, beatId: string) => {
    await flushAll();
    const result = await api.updateLibrary(libraryId, { beatId });
    adopt(result.series);
    toast("Still attached to this beat.");
  };

  const updateLibraryCaption = async (id: string, caption: string) => {
    await flushAll();
    const result = await api.updateLibrary(id, { caption });
    adopt(result.series);
  };

  const deleteLibrary = async (id: string) => {
    await flushAll();
    const result = await api.deleteLibrary(id);
    adopt(result.series);
  };

  const value = useMemo<StudioContextValue>(
    () => ({
      ready: ready && booted,
      error,
      series,
      route,
      saveState,
      toasts,
      studyOpen,
      setStudyOpen,
      modal,
      setModal,
      activeSeries,
      activeEpisode,
      focusedSeries,
      go,
      openTab,
      openEpisode,
      toast,
      updateSeries,
      updateEpisode,
      updateCast,
      repairEpisodeTitle,
      repairSeriesField,
      refreshBeats,
      rebuildScript,
      rebuildClips,
      createSeries: createSeriesAction,
      generateBeatImage,
      deleteSeries: deleteSeriesAction,
      createEpisode: createEpisodeAction,
      duplicateEpisode: duplicateEpisodeAction,
      deleteEpisode: deleteEpisodeAction,
      createCast: createCastAction,
      deleteCast: deleteCastAction,
      upload: uploadAction,
      clearMedia: clearMediaAction,
      attachLibrary,
      updateLibraryCaption,
      deleteLibrary,
    }),
    [ready, booted, error, series, route, saveState, toasts, studyOpen, modal, activeSeries, activeEpisode, focusedSeries],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const value = useContext(StudioContext);
  if (!value) throw new Error("useStudio must be used inside StudioProvider");
  return value;
}
