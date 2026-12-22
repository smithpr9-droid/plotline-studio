import { useEffect, useRef, useState } from "react";
import { previewCharacterVoice } from "../lib/speech";
import type { CastMember } from "../types";
import { useStudio } from "../studio";

export function VoicePreviewButton({ member, slot, sampleText }: { member: CastMember; slot: number; sampleText: string }) {
  const studio = useStudio();
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const stop = stopRef.current;
      stopRef.current = null;
      stop?.();
      if (stop && typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  const release = () => {
    stopRef.current = null;
    if (alive.current) setPlaying(false);
  };

  return (
    <button
      type="button"
      className={playing ? "btn btn-lavender voice-preview" : "btn btn-ghost voice-preview"}
      aria-pressed={playing}
      aria-label={playing ? `Stop preview for ${member.name}` : `Preview voice for ${member.name}`}
      data-testid={`preview-voice-${member.id}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        if (playing) {
          stopRef.current?.();
          return;
        }
        let handle: { stop: () => void } | null = null;
        try {
          handle = previewCharacterVoice(member, slot, sampleText, release);
        } catch {
          handle = null;
        }
        if (!handle) {
          studio.toast("This browser has no speech engine, so the locked voice can't play here. Try Chrome, Edge, or Safari.");
          return;
        }
        stopRef.current = handle.stop;
        setPlaying(true);
      }}
    >
      {playing ? "Stop preview" : "Preview voice"}
    </button>
  );
}
