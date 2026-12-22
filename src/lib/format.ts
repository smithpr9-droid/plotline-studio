import type { CastMember, Episode, Series } from "../types";

export function fmt(sec: number): string {
  const rounded = Math.max(0, Math.round(Number(sec) || 0));
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function fmtFine(sec: number): string {
  const safe = Math.max(0, Number(sec) || 0);
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  const tenth = Math.floor((safe % 1) * 10);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
}

export function slotsFor(series: Series, episode: Episode): (CastMember | null)[] {
  return [0, 1, 2].map((index) => series.cast.find((member) => member.id === episode.assignedIds[index]) || null);
}

export function speakerName(slots: (CastMember | null)[], slot: number): string {
  return slots[slot - 1]?.name || `@0${slot}`;
}

export function lineLabel(line: { startSec: number; slot: number; text: string }, slots: (CastMember | null)[]): string {
  return `${fmt(line.startSec)} - ${speakerName(slots, line.slot)}: ${line.text}`;
}

export function slugifyFile(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "episode";
}

export function timelineEnd(episode: Episode): number {
  const ends = [30, ...episode.lines.map((line) => line.endSec), ...episode.clips.map((clip) => clip.endSec)];
  return Math.min(60, Math.max(...ends, 1));
}

export function clipDuration(clips: { startSec: number; endSec: number }[]): number {
  return clips.reduce((sum, clip) => sum + Math.max(0, clip.endSec - clip.startSec), 0);
}

export function downloadText(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
