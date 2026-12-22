import * as raw from "../../shared/generate.js";
import type { CastMember, DialogueLine, Episode, Series } from "../types";

export type Draft = {
  seriesTitle: string;
  theme: string;
  episodeTitle: string;
  story: string;
  hook: string;
  twist: string;
  cliffhanger: string;
  unchanged: boolean;
  patternId: string;
};

type ScriptSeed = Omit<DialogueLine, "id" | "episodeId" | "sortOrder">;

export function autoHandle(name: string, slot: number | null): string {
  return raw.autoHandle(name, slot);
}

export function cleanHandle(value: string): string {
  return raw.cleanHandle(value);
}

export function draftUnlocked(input: {
  current: Omit<Draft, "unchanged" | "patternId">;
  locks: Episode["locks"];
  cast: (CastMember | null)[];
  seed: number;
}): Draft {
  return raw.draftUnlocked(input) as Draft;
}

export function deriveEpisode(episode: Episode, series: Pick<Series, "title" | "theme">, cast: CastMember[]): Episode {
  return raw.deriveEpisode(episode, series, cast) as Episode;
}

export function buildScript(episode: Episode, slots: (CastMember | null)[]): ScriptSeed[] {
  return raw.buildScript(episode, slots) as ScriptSeed[];
}

export function buildClips(): Array<{
  sortOrder: number;
  startSec: number;
  endSec: number;
  beatKey: string;
  motionPrompt: string;
  motionEdited: boolean;
}> {
  return raw.buildClips();
}
