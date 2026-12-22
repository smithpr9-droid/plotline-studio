import { useState } from "react";
import { copyText } from "../lib/format";
import { CHECKS } from "../lib/options";
import type { Beat } from "../types";
import { useStudio } from "../studio";
import { VerticalFrame } from "./ui";

export function SceneImages() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  if (!series || !episode) return null;
  const beats = [...episode.beats].sort((a, b) => a.sortOrder - b.sortOrder);
  const target = beats.find((beat) => beat.id === targetId) || beats[0];
  const updateBeat = (beatId: string, recipe: (beat: Beat) => Beat) => {
    studio.updateEpisode(episode.id, { beats: episode.beats.map((beat) => (beat.id === beatId ? recipe(beat) : beat)) });
  };
  const copyAll = async () => {
    const text = beats.map((beat) => `## ${beat.label} (${beat.timeRange})\n${beat.prompt}`).join("\n\n");
    const ok = await copyText(text);
    studio.toast(ok ? "All scene prompts copied." : "Could not copy. Select a prompt and copy it from there.");
  };
  return (
    <div className="workspace">
      <header className="page-head">
        <div>
          <h1>Scene Images</h1>
          <p>Five vertical beats. Prompts follow the locked handles until you edit them.</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={() => void copyAll()} data-testid="copy-all-prompts">
            Copy all prompts
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              setTargetId(target?.id || null);
              setLibraryOpen(true);
            }}
          >
            Picture Library
          </button>
        </div>
      </header>
      <div className="scene-list">
        {beats.map((beat) => (
          <article key={beat.id} className="card scene-row">
            <VerticalFrame
              imageUrl={beat.imageUrl}
              label={beat.label}
              timeRange={beat.timeRange}
              onUpload={(file) => void studio.upload("beat", beat.id, file)}
            />
            <div className="scene-copy">
              <div className="row-between">
                <h2>
                  {beat.label} <span>{beat.timeRange}</span>
                </h2>
                <div className="head-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      updateBeat(beat.id, (current) => ({ ...current, promptEdited: false }));
                      studio.toast(`${beat.label} prompt synced from the locks.`);
                    }}
                  >
                    Refresh from locks
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={async () => {
                      const ok = await copyText(beat.prompt);
                      studio.toast(ok ? `${beat.label} prompt copied.` : "Could not copy that prompt.");
                    }}
                  >
                    Copy
                  </button>
                </div>
              </div>
              <textarea
                aria-label={`${beat.label} image prompt`}
                value={beat.prompt}
                onChange={(event) => updateBeat(beat.id, (current) => ({ ...current, prompt: event.target.value, promptEdited: true }))}
              />
              {beat.promptEdited && <p className="micro">Edited by you. Refresh from locks to rebuild it.</p>}
              <div className="row-between">
                <div className="head-actions">
                  <button
                    type="button"
                    className="btn btn-gold"
                    data-testid={`generate-image-${beat.key}`}
                    disabled={generatingId === beat.id}
                    onClick={() => {
                      setGeneratingId(beat.id);
                      void studio
                        .generateBeatImage(beat.id, beat.prompt)
                        .catch(() => undefined)
                        .finally(() => setGeneratingId(null));
                    }}
                  >
                    {generatingId === beat.id ? "Generating…" : "Generate Image"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setTargetId(beat.id);
                      setLibraryOpen(true);
                    }}
                  >
                    Attach from library
                  </button>
                </div>
                {beat.imageUrl && (
                  <button type="button" className="btn btn-ghost danger-text" onClick={() => void studio.clearMedia("beat", beat.id)}>
                    Remove still
                  </button>
                )}
              </div>
            </div>
            <fieldset className="checklist">
              <legend>Continuity</legend>
              {CHECKS.map((item) => (
                <label key={item.key}>
                  <input
                    type="checkbox"
                    checked={!!beat.checklist[item.key]}
                    onChange={(event) =>
                      updateBeat(beat.id, (current) => ({
                        ...current,
                        checklist: { ...current.checklist, [item.key]: event.target.checked },
                      }))
                    }
                  />
                  {item.label}
                </label>
              ))}
            </fieldset>
          </article>
        ))}
      </div>
      {libraryOpen && (
        <div className="overlay" role="presentation" onMouseDown={() => setLibraryOpen(false)}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Picture library" onMouseDown={(event) => event.stopPropagation()}>
            <header className="modal-head">
              <div>
                <h2>Picture Library</h2>
                <p className="micro">{target ? `Attaching to ${target.label}.` : "Stills saved with this series."}</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close picture library" onClick={() => setLibraryOpen(false)}>
                ×
              </button>
            </header>
            <label className="btn btn-gold file-btn">
              Upload a still
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void studio.upload("library", series.id, file);
                }}
              />
            </label>
            <div className="library-photos">
              {series.library.length === 0 && <p>No stills yet. Upload one, or generate outside Plotline and bring it back.</p>}
              {series.library.map((item) => (
                <figure key={item.id}>
                  <img src={item.url} alt={item.caption || "Library still"} />
                  <figcaption>
                    <input
                      aria-label="Still caption"
                      defaultValue={item.caption}
                      onBlur={(event) => {
                        if (event.target.value !== item.caption) void studio.updateLibraryCaption(item.id, event.target.value);
                      }}
                    />
                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={!target}
                        onClick={() => {
                          if (target) void studio.attachLibrary(item.id, target.id);
                        }}
                      >
                        Attach
                      </button>
                      <button type="button" className="btn btn-ghost danger-text" onClick={() => void studio.deleteLibrary(item.id)}>
                        Remove
                      </button>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
