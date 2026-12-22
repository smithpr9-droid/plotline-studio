import { useEffect, useRef, useState } from "react";
import { copyText, fmt, slotsFor, speakerName, timelineEnd } from "../lib/format";
import { SFX } from "../lib/options";
import { speechAvailable, startDialogue } from "../lib/speech";
import type { DialogueLine } from "../types";
import { useStudio } from "../studio";

export function VoiceSfx() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timeRef = useRef(0);
  const handle = useRef<{ stop: () => void } | null>(null);
  useEffect(() => () => handle.current?.stop(), []);
  if (!series || !episode) return null;
  const slots = slotsFor(series, episode);
  const lines = [...episode.lines].sort((a, b) => a.startSec - b.startSec || a.sortOrder - b.sortOrder);
  const duration = timelineEnd(episode);
  const activeId = lines.find((line) => time >= line.startSec && time < line.endSec)?.id;
  const stop = (reset = false) => {
    handle.current?.stop();
    handle.current = null;
    setPlaying(false);
    if (reset) {
      timeRef.current = 0;
      setTime(0);
    }
  };
  const play = (from = timeRef.current) => {
    handle.current?.stop();
    const startAt = from >= duration ? 0 : from;
    timeRef.current = startAt;
    setTime(startAt);
    setPlaying(true);
    handle.current = startDialogue({
      lines,
      cast: slots,
      from: startAt,
      duration,
      onTime: (next, done) => {
        timeRef.current = next;
        setTime(next);
        if (done) setPlaying(false);
      },
    });
  };
  const updateLines = (next: DialogueLine[]) => {
    studio.updateEpisode(episode.id, { lines: next.map((line, index) => ({ ...line, sortOrder: index })), scriptCustom: true });
  };
  const scriptText = lines
    .map((line) => `${fmt(line.startSec)}–${fmt(line.endSec)} ${slots[line.slot - 1]?.handle || `@0${line.slot}`} (${speakerName(slots, line.slot)}): ${line.text}${line.emotion ? ` [${line.emotion}]` : ""}${line.sfx ? ` / SFX: ${line.sfx}` : ""}${line.dialectNote ? ` / ${line.dialectNote}` : ""}`)
    .join("\n");
  return (
    <div className="workspace">
      <header className="page-head">
        <div>
          <h1>Voice & SFX</h1>
          <p>Thirty seconds, three voices. Play the pacing here before you record anywhere else.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-gold" data-testid="play-voice" onClick={() => (playing ? stop(false) : play())}>
            {playing ? "Pause" : "Play 30s"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => stop(true)}>
            Stop
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              const ok = await copyText(scriptText);
              studio.toast(ok ? "Voice-over script copied." : "Could not copy the script.");
            }}
          >
            Copy voice-over script
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              if (!episode.scriptCustom) {
                studio.rebuildScript();
                return;
              }
              studio.setModal({
                type: "confirm",
                title: "Rebuild the script from the beats?",
                body: "Your edited lines will be replaced. Locked Main Stage text stays as it is and becomes the new spoken draft.",
                confirm: "Rebuild script",
                action: () => studio.rebuildScript(),
              });
            }}
          >
            Rebuild from beats
          </button>
        </div>
      </header>
      {!speechAvailable() && <p className="banner">This browser has no speech engine. The clock and highlights still run, so you can check the pacing.</p>}
      {episode.scriptCustom && <p className="banner">These lines are yours. Beat edits will not replace them unless you rebuild.</p>}
      <div className="ruler" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (time / duration) * 100)}%` }} />
      </div>
      <p className="clock">
        {fmt(time)} / {fmt(duration)}
      </p>
      <div className="voice-list">
        {lines.map((line, index) => (
          <article key={line.id} className={line.id === activeId ? "card line-card active" : "card line-card"}>
            <div className="time-pair">
              <label>
                In
                <input
                  inputMode="decimal"
                  aria-label={`Line ${index + 1} start`}
                  value={line.startSec}
                  onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, startSec: Number(event.target.value) || 0 } : item)))}
                />
              </label>
              <label>
                Out
                <input
                  inputMode="decimal"
                  aria-label={`Line ${index + 1} end`}
                  value={line.endSec}
                  onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, endSec: Number(event.target.value) || 0 } : item)))}
                />
              </label>
            </div>
            <label>
              Character
              <select
                aria-label={`Line ${index + 1} character`}
                value={line.slot}
                onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, slot: Number(event.target.value) } : item)))}
              >
                {[1, 2, 3].map((slot) => (
                  <option key={slot} value={slot}>
                    {slots[slot - 1]?.handle || `@0${slot}`} {slots[slot - 1]?.name || ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="grow">
              Line
              <textarea rows={2} aria-label={`Line ${index + 1} text`} value={line.text} onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, text: event.target.value } : item)))} />
            </label>
            <label>
              Emotion
              <input aria-label={`Line ${index + 1} emotion`} value={line.emotion} onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, emotion: event.target.value } : item)))} />
            </label>
            <label>
              Dialect / pronunciation
              <input aria-label={`Line ${index + 1} dialect note`} value={line.dialectNote} onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, dialectNote: event.target.value } : item)))} />
            </label>
            <label>
              SFX / music
              <input list="sfx-list" aria-label={`Line ${index + 1} sound`} value={line.sfx} onChange={(event) => updateLines(lines.map((item) => (item.id === line.id ? { ...item, sfx: event.target.value } : item)))} />
            </label>
            <div className="icon-col">
              <button type="button" className="btn btn-ghost" aria-label="Move line earlier" onClick={() => moveLine(lines, index, -1, updateLines)}>
                ↑
              </button>
              <button type="button" className="btn btn-ghost" aria-label="Move line later" onClick={() => moveLine(lines, index, 1, updateLines)}>
                ↓
              </button>
              <button type="button" className="btn btn-ghost danger-text" aria-label="Remove line" onClick={() => updateLines(lines.filter((item) => item.id !== line.id))}>
                ×
              </button>
            </div>
          </article>
        ))}
      </div>
      <datalist id="sfx-list">
        {SFX.map((cue) => (
          <option key={cue} value={cue} />
        ))}
      </datalist>
      <button
        type="button"
        className="btn btn-lavender"
        onClick={() =>
          updateLines([
            ...lines,
            {
              id: crypto.randomUUID(),
              episodeId: episode.id,
              sortOrder: lines.length,
              startSec: Math.min(28, duration),
              endSec: Math.min(30, duration),
              slot: 1,
              text: "",
              emotion: "measured",
              dialectNote: "",
              sfx: "",
            },
          ])
        }
      >
        Add a line
      </button>
    </div>
  );
}

function moveLine(lines: DialogueLine[], index: number, direction: -1 | 1, update: (lines: DialogueLine[]) => void) {
  const target = index + direction;
  if (target < 0 || target >= lines.length) return;
  const next = lines.map((line) => ({ ...line }));
  const start = next[index].startSec;
  const end = next[index].endSec;
  next[index].startSec = next[target].startSec;
  next[index].endSec = next[target].endSec;
  next[target].startSec = start;
  next[target].endSec = end;
  update(next);
}
