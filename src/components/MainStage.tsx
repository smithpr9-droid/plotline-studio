import { useEffect, useState, type ReactNode } from "react";
import { lineLabel, slotsFor } from "../lib/format";
import { cancelActiveSpeech, characterSampleLine } from "../lib/speech";
import { useStudio } from "../studio";
import { VoicePreviewButton } from "./VoicePreviewButton";
import { LockIcon, Portrait, Toggle } from "./ui";

export function MainStage() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  const [seed, setSeed] = useState(1);
  useEffect(() => cancelActiveSpeech, []);
  if (!series || !episode) return null;
  const slots = slotsFor(series, episode);
  const lockedCount = Object.values(episode.locks).filter(Boolean).length;
  const beats = [...episode.beats].sort((a, b) => a.sortOrder - b.sortOrder);
  const preview = beats.slice(0, 4);
  const lines = [...episode.lines].sort((a, b) => a.startSec - b.startSec).slice(0, 4);
  return (
    <div className="workspace">
      <div className="stage-grid">
        <aside className="card cast-panel">
          <h2>Locked Cast ({slots.filter(Boolean).length})</h2>
          {slots.map((member, index) => (
            <div className="person" key={member?.id || `empty-${index}`}>
              {member ? (
                <>
                  <Portrait url={member.portraitUrl} name={member.name} />
                  <div className="handle-row">
                    <span>{member.handle}</span>
                    {member.locked && (
                      <span className="gold-lock" title="Cast and voice locked">
                        <LockIcon />
                      </span>
                    )}
                  </div>
                  <span className={member.locked ? "pill" : "pill off"}>{member.locked ? "Voice Locked" : "Voice open"}</span>
                  <VoicePreviewButton member={member} slot={index + 1} sampleText={characterSampleLine(member, index + 1, episode.lines)} />
                </>
              ) : (
                <button type="button" className="empty-person" onClick={() => studio.openTab("cast")}>
                  <span className="avatar avatar-fallback">0{index + 1}</span>
                  <span>Assign @{String(index + 1).padStart(2, "0")}</span>
                </button>
              )}
            </div>
          ))}
        </aside>
        <section className="stage-main">
          <header className="stage-head">
            <div>
              <h1>Episode Main Stage — 30s Micro-Drama</h1>
              <p className="micro">{lockedCount} of 7 beats locked. Refresh rewrites only the open ones.</p>
            </div>
            <button
              type="button"
              className="btn btn-gold"
              data-testid="generate-beats"
              onClick={() => {
                studio.refreshBeats(seed);
                setSeed((value) => value + 1);
              }}
            >
              Generate / Refresh Unlocked Beats
            </button>
          </header>
          <div className="beat-stack">
            <Beat label="Series Name" hint="Shared across every episode" locked={episode.locks.seriesName} testId="seriesName" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, seriesName: value } })}>
              <input className="plain" aria-label="Series name" data-testid="field-seriesName" value={series.title} onChange={(event) => studio.updateSeries(series.id, { title: event.target.value })} onBlur={() => studio.repairSeriesField(series.id, "title")} />
            </Beat>
            <Beat label="Theme" hint="Shared across every episode" locked={episode.locks.theme} testId="theme" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, theme: value } })}>
              <input className="plain" aria-label="Theme" data-testid="field-theme" value={series.theme} onChange={(event) => studio.updateSeries(series.id, { theme: event.target.value })} />
            </Beat>
            <Beat label="Episode Title" locked={episode.locks.episodeTitle} testId="episodeTitle" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, episodeTitle: value } })}>
              <div className="ep-inline">
                <span className="ep-mark">Ep.</span>
                <input
                  className="num"
                  inputMode="numeric"
                  aria-label="Episode number on the card"
                  style={{ width: `${String(episode.number).length}ch` }}
                  value={episode.number}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isInteger(next) && next >= 1 && next <= 999) studio.updateEpisode(episode.id, { number: next });
                  }}
                />
                <span className="ep-colon">:</span>
                <input className="plain" aria-label="Episode title" data-testid="field-episodeTitle" value={episode.title} onChange={(event) => studio.updateEpisode(episode.id, { title: event.target.value })} onBlur={() => studio.repairEpisodeTitle(episode.id)} />
              </div>
            </Beat>
            <Beat label="Story" locked={episode.locks.story} testId="story" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, story: value } })}>
              <textarea className="plain" rows={2} aria-label="Story" data-testid="field-story" value={episode.story} onChange={(event) => studio.updateEpisode(episode.id, { story: event.target.value })} />
            </Beat>
            <Beat label="Hook (0–3s)" locked={episode.locks.hook} testId="hook" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, hook: value } })}>
              <textarea className="plain" rows={2} aria-label="Hook" data-testid="field-hook" value={episode.hook} onChange={(event) => studio.updateEpisode(episode.id, { hook: event.target.value })} />
            </Beat>
            <Beat label="Plot Twist (15s)" locked={episode.locks.twist} testId="twist" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, twist: value } })}>
              <textarea className="plain" rows={2} aria-label="Plot twist" data-testid="field-twist" value={episode.twist} onChange={(event) => studio.updateEpisode(episode.id, { twist: event.target.value })} />
            </Beat>
            <Beat label="Cliffhanger (27–30s)" locked={episode.locks.cliffhanger} testId="cliffhanger" onLock={(value) => studio.updateEpisode(episode.id, { locks: { ...episode.locks, cliffhanger: value } })}>
              <textarea className="plain" rows={2} aria-label="Cliffhanger" data-testid="field-cliffhanger" value={episode.cliffhanger} onChange={(event) => studio.updateEpisode(episode.id, { cliffhanger: event.target.value })} />
            </Beat>
          </div>
        </section>
        <div className="rail">
          <section className="card prompt-card">
            <h2>Image Prompts</h2>
            <div className="thumbs">
              {preview.map((beat) => (
                <button key={beat.id} type="button" className="thumb" onClick={() => studio.openTab("scenes")}>
                  {beat.imageUrl ? <img src={beat.imageUrl} alt={`${beat.label} scene`} /> : <span>{beat.label}</span>}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-gold wide" data-testid="generate-images" onClick={() => studio.openTab("scenes")}>
              Generate Scene Images
            </button>
          </section>
          <section className="card script-card">
            <h2>Script & Scenes</h2>
            <ul className="script-list">
              {lines.map((line) => (
                <li key={line.id}>{lineLabel(line, slots)}</li>
              ))}
              {lines.length === 0 && <li className="micro">Lines appear here as soon as the beats have words.</li>}
            </ul>
            <button type="button" className="btn btn-lavender wide" data-testid="generate-voice" onClick={() => studio.openTab("voice")}>
              Generate Voice & Video
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function Beat({
  label,
  hint,
  locked,
  onLock,
  testId,
  children,
}: {
  label: string;
  hint?: string;
  locked: boolean;
  onLock: (value: boolean) => void;
  testId: string;
  children: ReactNode;
}) {
  return (
    <section className={locked ? "beat-card locked" : "beat-card"}>
      <div>
        <div className="beat-label">{label}</div>
        {hint && <div className="micro">{hint}</div>}
        {children}
      </div>
      <Toggle on={locked} onChange={onLock} label={`Lock ${label}`} testId={`lock-${testId}`} />
    </section>
  );
}
