import { useEffect, useMemo, useRef, useState } from "react";
import { buildPack } from "../lib/exportPack";
import { copyText, downloadText, fmt, lineLabel, slotsFor, timelineEnd } from "../lib/format";
import { recordStoryboard, type StorySegment } from "../lib/record";
import { useStudio } from "../studio";
import { VerticalFrame } from "./ui";

export function ExportView() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const timeRef = useRef(0);
  const playRef = useRef(false);
  const signal = useRef({ cancelled: false });
  const pack = useMemo(() => (series && episode ? buildPack(series, episode) : null), [series, episode]);
  useEffect(() => () => {
    playRef.current = false;
  }, []);
  if (!series || !episode || !pack) return null;
  const slots = slotsFor(series, episode);
  const duration = timelineEnd(episode);
  const segments = storySegments(episode, slots);
  const current = segments.find((segment) => time >= segment.start && time < segment.end) || segments[segments.length - 1];
  const activeLine = [...episode.lines].sort((a, b) => a.startSec - b.startSec).find((line) => time >= line.startSec && time < line.endSec);
  const caption = activeLine ? lineLabel(activeLine, slots) : current?.caption || current?.label || "";
  const hasImage = episode.beats.some((beat) => beat.imageUrl);
  const play = () => {
    if (playRef.current) {
      playRef.current = false;
      setPlaying(false);
      return;
    }
    const startAt = timeRef.current >= duration ? 0 : timeRef.current;
    timeRef.current = startAt;
    setTime(startAt);
    playRef.current = true;
    setPlaying(true);
    const origin = performance.now() - startAt * 1000;
    const frame = () => {
      if (!playRef.current) return;
      const next = (performance.now() - origin) / 1000;
      if (!playRef.current) return;
      if (next >= duration) {
        timeRef.current = duration;
        setTime(duration);
        playRef.current = false;
        setPlaying(false);
        return;
      }
      timeRef.current = next;
      setTime(next);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  return (
    <div className="workspace export-layout">
      <section className="card pack">
        <header className="page-head tight">
          <div>
            <h1>Episode Production Pack</h1>
            <p>
              {series.title} · Ep. {episode.number}: {episode.title}
            </p>
          </div>
        </header>
        <div className="head-actions wrap">
          <button
            type="button"
            className="btn btn-gold"
            data-testid="export-markdown"
            onClick={async () => {
              const ok = await copyText(pack.markdown);
              studio.toast(ok ? "Markdown pack copied." : "Could not copy. Download the file instead.");
            }}
          >
            Copy Markdown
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => downloadText(`${pack.base}.md`, pack.markdown, "text/markdown")}>
            Download .md
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="export-json"
            onClick={async () => {
              const ok = await copyText(pack.json);
              studio.toast(ok ? "JSON pack copied." : "Could not copy. Download the file instead.");
            }}
          >
            Copy JSON
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => downloadText(`${pack.base}.json`, pack.json, "application/json")}>
            Download .json
          </button>
        </div>
        <pre className="pack-preview">{pack.markdown}</pre>
      </section>
      <section className="card player-card">
        <h2>9:16 Storyboard Preview</h2>
        <div className="player-stage">
          <VerticalFrame imageUrl={current?.imageUrl || null} label={current?.label || "Scene"} timeRange={fmt(time)} />
          <p className="caption">{caption}</p>
        </div>
        <input
          className="scrub"
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={time}
          aria-label="Storyboard time"
          onChange={(event) => {
            playRef.current = false;
            setPlaying(false);
            const next = Number(event.target.value);
            timeRef.current = next;
            setTime(next);
          }}
        />
        <div className="head-actions">
          <button type="button" className="btn btn-lavender" data-testid="play-storyboard" onClick={play}>
            {playing ? "Pause" : "Play storyboard"}
          </button>
          <span className="clock">
            {fmt(time)} / {fmt(duration)}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-gold wide"
          data-testid="export-video"
          disabled={!hasImage || recording}
          onClick={() => {
            signal.current = { cancelled: false };
            setRecording(true);
            setProgress(0);
            void recordStoryboard({
              segments,
              title: `${series.title} · Ep. ${episode.number}`,
              duration,
              signal: signal.current,
              onProgress: setProgress,
            })
              .then((result) => {
                if (!result) {
                  studio.toast("Recording cancelled.");
                  return;
                }
                const url = URL.createObjectURL(result.blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${pack.base}-storyboard.${result.ext}`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(url);
                studio.toast(`Storyboard video saved as ${result.ext.toUpperCase()}.`);
              })
              .catch((caught: Error) => studio.toast(caught.message))
              .finally(() => setRecording(false));
          }}
        >
          {recording ? `Recording ${fmt(progress)} / ${fmt(duration)}` : "Export Storyboard Video (WebM/MP4)"}
        </button>
        {recording && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              signal.current.cancelled = true;
            }}
          >
            Cancel recording
          </button>
        )}
        {!hasImage && <p className="micro">Add at least one scene image to export a storyboard video. The preview still plays with captions.</p>}
        <p className="micro">Chrome saves WebM. A browser that can record MP4 will save MP4 instead. The file is a captioned 9:16 storyboard, not a finished camera cut.</p>
      </section>
    </div>
  );
}

function storySegments(episode: NonNullable<ReturnType<typeof useStudio>["activeEpisode"]>, slots: ReturnType<typeof slotsFor>): StorySegment[] {
  const clips = [...episode.clips].sort((a, b) => a.startSec - b.startSec);
  return clips.map((clip) => {
    const beat = episode.beats.find((item) => item.key === clip.beatKey);
    const line = episode.lines.find((item) => item.startSec < clip.endSec && item.endSec > clip.startSec);
    return {
      start: clip.startSec,
      end: clip.endSec,
      label: beat?.label || clip.beatKey,
      imageUrl: beat?.imageUrl || null,
      caption: line ? lineLabel(line, slots) : beat?.label || "",
    };
  });
}
