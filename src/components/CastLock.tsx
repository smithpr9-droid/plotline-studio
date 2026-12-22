import { useEffect, useState } from "react";
import { LOOK_CHIPS, lookFor, suggestLook } from "../../shared/wizard.js";
import { ACCENTS, ENERGIES, PACINGS, TONES } from "../lib/options";
import { cancelActiveSpeech, characterSampleLine } from "../lib/speech";
import type { CastMember } from "../types";
import { useStudio } from "../studio";
import { VoicePreviewButton } from "./VoicePreviewButton";
import { Portrait, Toggle } from "./ui";

export function CastLock() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  useEffect(() => cancelActiveSpeech, []);
  if (!series || !episode) return null;
  const slots = [0, 1, 2].map((index) => series.cast.find((member) => member.id === episode.assignedIds[index]) || null);
  const assign = (index: number, castId: string | null) => {
    const next = [...episode.assignedIds];
    while (next.length < 3) next.push(null);
    if (castId) {
      const existing = next.indexOf(castId);
      if (existing >= 0) next[existing] = next[index] || null;
    }
    next[index] = castId;
    studio.updateEpisode(episode.id, { assignedIds: next });
  };
  return (
    <div className="workspace cast-page">
      <header className="page-head">
        <div>
          <h1>Cast Lock</h1>
          <p>Three characters per episode. The rest of the company stays in the series library until you assign them.</p>
        </div>
      </header>
      <div className="slot-grid">
        {slots.map((member, index) => (
          <article key={member?.id || `slot-${index}`} className="card cast-card">
            <header className="slot-head">
              <span>Slot {String(index + 1).padStart(2, "0")}</span>
              {member?.locked && <em className="pill">Voice Locked</em>}
            </header>
            {member ? (
              <CastEditor member={member} slot={index + 1} premise={`${series.title} ${series.theme} ${episode.story}`} sampleText={characterSampleLine(member, index + 1, episode.lines)} onChange={(patch) => studio.updateCast(member.id, patch)} onUpload={(file) => void studio.upload("portrait", member.id, file)} onClear={() => void studio.clearMedia("portrait", member.id)} />
            ) : (
              <div className="empty-slot">
                <Portrait url={null} name={`${index + 1}`} size={96} />
                <p>This slot is open.</p>
              </div>
            )}
            <label className="assign-row">
              {member ? "Replace this slot" : "Assign from the library"}
              <select
                aria-label={`Assign slot ${index + 1}`}
                value={member?.id || ""}
                onChange={(event) => assign(index, event.target.value || null)}
              >
                <option value="">Empty slot</option>
                {series.cast.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.handle} — {candidate.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-ghost" onClick={() => void studio.createCast(series.id, { episodeId: episode.id, slot: index + 1, name: `Character ${index + 1}` })}>
              Create a character here
            </button>
          </article>
        ))}
      </div>
      <section className="card library-block">
        <header className="section-head">
          <div>
            <h2>Series cast library</h2>
            <p className="micro">Keep more than three people here. Only the slots above appear in this episode.</p>
          </div>
          <button type="button" className="btn btn-gold" onClick={() => void studio.createCast(series.id, { name: "New Character" })}>
            Add to library
          </button>
        </header>
        <div className="library-grid">
          {series.cast.map((member) => {
            const slot = episode.assignedIds.indexOf(member.id);
            return (
              <article key={member.id} className="library-card">
                <Portrait url={member.portraitUrl} name={member.name} size={64} />
                <div>
                  <strong>{member.name}</strong>
                  <span>{member.handle}</span>
                  <em>{slot >= 0 ? `In this episode as @0${slot + 1}` : "On the bench"}</em>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost danger-text"
                  onClick={() =>
                    studio.setModal({
                      type: "confirm",
                      title: `Remove ${member.name}?`,
                      body: "They leave the series library and every episode that uses them.",
                      confirm: "Remove character",
                      danger: true,
                      action: () => studio.deleteCast(member.id),
                    })
                  }
                >
                  Remove
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function CastEditor({
  member,
  slot,
  premise,
  sampleText,
  onChange,
  onUpload,
  onClear,
}: {
  member: CastMember;
  slot: number;
  premise: string;
  sampleText: string;
  onChange: (patch: Partial<CastMember>) => void;
  onUpload: (file: File) => void;
  onClear: () => void;
}) {
  const [reroll, setReroll] = useState(0);
  const applyLook = (look: string, seed: number) => {
    const next = lookFor(look, premise, seed);
    onChange({
      wardrobe: next.wardrobe,
      hairstyle: next.hairstyle,
      visualDetails: next.visualDetails,
      voiceTone: next.voiceTone,
      voiceAccent: next.voiceAccent,
      voiceEnergy: next.voiceEnergy,
      voicePacing: next.voicePacing,
    });
  };
  useEffect(() => {
    if (member.wardrobe.trim()) return;
    const next = suggestLook({ premise, roleIndex: slot - 1, seed: slot });
    onChange({
      wardrobe: next.wardrobe,
      hairstyle: next.hairstyle,
      visualDetails: next.visualDetails,
      voiceTone: next.voiceTone,
      voiceAccent: next.voiceAccent,
      voiceEnergy: next.voiceEnergy,
      voicePacing: next.voicePacing,
    });
  }, [member.id, member.wardrobe, onChange, premise, slot]);
  return (
    <div className="cast-editor">
      <div className="portrait-row">
        <label className="avatar-btn">
          <Portrait url={member.portraitUrl} name={member.name} size={104} />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
          <span>Upload portrait</span>
        </label>
        {member.portraitUrl && (
          <button type="button" className="btn btn-ghost" onClick={onClear}>
            Remove portrait
          </button>
        )}
      </div>
      <label>
        Name
        <input value={member.name} aria-label={`${member.handle} name`} onChange={(event) => onChange({ name: event.target.value })} />
      </label>
      <label>
        Handle
        <input value={member.handle} aria-label={`${member.name} handle`} onChange={(event) => onChange({ handle: event.target.value })} />
      </label>
      <div className="look-tools">
        <div className="choice-row">
          {LOOK_CHIPS.map((look) => (
            <button key={look} type="button" className="chip" onClick={() => applyLook(look, reroll)}>
              {look}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const nextSeed = reroll + 1;
            setReroll(nextSeed);
            const next = suggestLook({ premise, roleIndex: slot - 1, seed: nextSeed });
            onChange({
              wardrobe: next.wardrobe,
              hairstyle: next.hairstyle,
              visualDetails: next.visualDetails,
              voiceTone: next.voiceTone,
              voiceAccent: next.voiceAccent,
              voiceEnergy: next.voiceEnergy,
              voicePacing: next.voicePacing,
            });
          }}
        >
          Suggest wardrobe
        </button>
      </div>
      <label>
        Wardrobe
        <textarea rows={2} value={member.wardrobe} aria-label={`${member.name} wardrobe`} onChange={(event) => onChange({ wardrobe: event.target.value })} />
      </label>
      <label>
        Hairstyle
        <textarea rows={2} value={member.hairstyle} aria-label={`${member.name} hairstyle`} onChange={(event) => onChange({ hairstyle: event.target.value })} />
      </label>
      <label>
        Key visual details
        <textarea rows={2} value={member.visualDetails} aria-label={`${member.name} visual details`} onChange={(event) => onChange({ visualDetails: event.target.value })} />
      </label>
      <div className="voice-grid">
        <label>
          Tone
          <select value={member.voiceTone} aria-label={`${member.name} tone`} onChange={(event) => onChange({ voiceTone: event.target.value })}>
            {TONES.map((tone) => (
              <option key={tone}>{tone}</option>
            ))}
          </select>
        </label>
        <label>
          Accent / dialect
          <select value={member.voiceAccent} aria-label={`${member.name} accent`} onChange={(event) => onChange({ voiceAccent: event.target.value })}>
            {ACCENTS.map((accent) => (
              <option key={accent}>{accent}</option>
            ))}
          </select>
        </label>
        <label>
          Energy
          <select value={member.voiceEnergy} aria-label={`${member.name} energy`} onChange={(event) => onChange({ voiceEnergy: event.target.value })}>
            {ENERGIES.map((energy) => (
              <option key={energy}>{energy}</option>
            ))}
          </select>
        </label>
        <label>
          Pacing
          <select value={member.voicePacing} aria-label={`${member.name} pacing`} onChange={(event) => onChange({ voicePacing: event.target.value })}>
            {PACINGS.map((pacing) => (
              <option key={pacing}>{pacing}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="lock-row">
        <div>
          <strong>Lock Cast & Voice</strong>
          <p className="micro">Locked looks and voices are repeated in every image and speech preview.</p>
        </div>
        <div className="lock-actions">
          <VoicePreviewButton member={member} slot={slot} sampleText={sampleText} />
          <Toggle on={member.locked} onChange={(locked) => onChange({ locked })} label={`Lock cast and voice for ${member.name}`} testId={`cast-lock-${member.handle}`} />
        </div>
      </div>
    </div>
  );
}
