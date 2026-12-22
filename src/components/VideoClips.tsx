import { clipDuration, fmt } from "../lib/format";
import type { Clip } from "../types";
import { useStudio } from "../studio";

export function VideoClips() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  if (!series || !episode) return null;
  const clips = [...episode.clips].sort((a, b) => a.startSec - b.startSec || a.sortOrder - b.sortOrder);
  const total = clipDuration(clips);
  const update = (next: Clip[], custom = true) => {
    studio.updateEpisode(episode.id, { clips: next.map((clip, index) => ({ ...clip, sortOrder: index })), clipsCustom: custom });
  };
  const tone = total >= 28 && total <= 32 ? "good" : "warn";
  return (
    <div className="workspace">
      <header className="page-head">
        <div>
          <h1>Video Clips</h1>
          <p>A 9:16 timeline of about 30 seconds. Each card is one image-to-video shot.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={() => studio.rebuildClips()}>
            Rebuild 30s timeline
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              const end = clips.reduce((max, clip) => Math.max(max, clip.endSec), 0);
              update([
                ...clips,
                {
                  id: crypto.randomUUID(),
                  episodeId: episode.id,
                  sortOrder: clips.length,
                  startSec: end,
                  endSec: Math.min(60, end + 3),
                  beatKey: "build",
                  motionPrompt: "",
                  motionEdited: false,
                  videoUrl: null,
                },
              ]);
            }}
          >
            Add clip
          </button>
        </div>
      </header>
      <p className={`banner ${tone}`}>
        Timeline runs {total.toFixed(1)}s. {tone === "good" ? "That is a 30-second episode." : "Micro-dramas land at 30 seconds."}
      </p>
      <div className="clip-list">
        {clips.map((clip, index) => {
          const beat = episode.beats.find((item) => item.key === clip.beatKey);
          const seconds = Math.max(0, clip.endSec - clip.startSec);
          return (
            <article key={clip.id} className="card clip-card">
              <div className="clip-still">
                {beat?.imageUrl ? <img src={beat.imageUrl} alt="" /> : <span>{beat?.label || "No still"}</span>}
                {clip.videoUrl && <video src={clip.videoUrl} controls playsInline />}
              </div>
              <div className="clip-body">
                <div className="row-between">
                  <h2>
                    {fmt(clip.startSec)}–{fmt(clip.endSec)} <span>{seconds.toFixed(1)}s</span>
                  </h2>
                  <div className="head-actions">
                    <button type="button" className="btn btn-ghost" aria-label="Move clip earlier" onClick={() => moveClip(clips, index, -1, update)}>
                      ↑
                    </button>
                    <button type="button" className="btn btn-ghost" aria-label="Move clip later" onClick={() => moveClip(clips, index, 1, update)}>
                      ↓
                    </button>
                    <button type="button" className="btn btn-ghost danger-text" onClick={() => update(clips.filter((item) => item.id !== clip.id))}>
                      Remove
                    </button>
                  </div>
                </div>
                <div className="clip-fields">
                  <label>
                    In
                    <input inputMode="decimal" aria-label="Clip start" value={clip.startSec} onChange={(event) => update(clips.map((item) => (item.id === clip.id ? { ...item, startSec: Number(event.target.value) || 0 } : item)))} />
                  </label>
                  <label>
                    Out
                    <input inputMode="decimal" aria-label="Clip end" value={clip.endSec} onChange={(event) => update(clips.map((item) => (item.id === clip.id ? { ...item, endSec: Number(event.target.value) || 0 } : item)))} />
                  </label>
                  <label>
                    Scene
                    <select aria-label="Paired scene" value={clip.beatKey} onChange={(event) => update(clips.map((item) => (item.id === clip.id ? { ...item, beatKey: event.target.value } : item)))}>
                      {episode.beats.map((item) => (
                        <option key={item.id} value={item.key}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="file-line">
                    {clip.videoUrl ? "Replace video" : "Upload video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void studio.upload("clip", clip.id, file);
                      }}
                    />
                  </label>
                </div>
                <label>
                  Motion / camera prompt
                  <textarea
                    rows={4}
                    aria-label="Motion prompt"
                    value={clip.motionPrompt}
                    onChange={(event) => update(clips.map((item) => (item.id === clip.id ? { ...item, motionPrompt: event.target.value, motionEdited: true } : item)))}
                  />
                </label>
                {clip.videoUrl && (
                  <button type="button" className="btn btn-ghost danger-text" onClick={() => void studio.clearMedia("clip", clip.id)}>
                    Remove video preview
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function moveClip(clips: Clip[], index: number, direction: -1 | 1, update: (clips: Clip[]) => void) {
  const target = index + direction;
  if (target < 0 || target >= clips.length) return;
  const next = clips.map((clip) => ({ ...clip }));
  const start = next[index].startSec;
  const end = next[index].endSec;
  next[index].startSec = next[target].startSec;
  next[index].endSec = next[target].endSec;
  next[target].startSec = start;
  next[target].endSec = end;
  update(next);
}
