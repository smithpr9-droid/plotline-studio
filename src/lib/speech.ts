import type { CastMember, DialogueLine } from "../types";

const TONE_PITCH: Record<string, number> = {
  warm: 1,
  icy: 0.82,
  breathy: 1.16,
  commanding: 0.78,
  velvet: 0.92,
  trembling: 1.2,
  bright: 1.1,
};
const ENERGY_VOLUME: Record<string, number> = { low: 0.68, medium: 0.88, high: 1 };
const PACING_RATE: Record<string, number> = { slow: 0.86, measured: 0.98, brisk: 1.08, urgent: 1.16 };

function preferredLang(accent: string): string {
  const value = accent.toLowerCase();
  if (value.includes("british")) return "en-GB";
  if (value.includes("irish")) return "en-IE";
  if (value.includes("french")) return "fr-FR";
  if (value.includes("korean")) return "ko-KR";
  if (value.includes("spanish") || value.includes("mexican")) return "es-MX";
  if (value.includes("jamaican")) return "en-JM";
  return "en-US";
}

function pickVoice(voices: SpeechSynthesisVoice[], slot: number, accent: string): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const lang = preferredLang(accent).slice(0, 2).toLowerCase();
  const pool = voices.filter((voice) => voice.lang.toLowerCase().startsWith(lang));
  const list = pool.length ? pool : voices;
  const female = list.filter((voice) => /female|woman|samantha|victoria|zira|susan|google uk english female|google us english/i.test(voice.name));
  const male = list.filter((voice) => /male|david|daniel|alex|fred|google uk english male/i.test(voice.name));
  if (slot === 2) return male[0] || list[slot % list.length] || null;
  const women = female.length ? female : list;
  return women[slot % women.length] || null;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  if (!synth) return Promise.resolve([]);
  const existing = synth.getVoices();
  if (existing.length) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(synth.getVoices()), 700);
    synth.addEventListener(
      "voiceschanged",
      () => {
        window.clearTimeout(timer);
        resolve(synth.getVoices());
      },
      { once: true },
    );
  });
}

function configureUtterance(utterance: SpeechSynthesisUtterance, member: CastMember | null | undefined, slot: number, voices: SpeechSynthesisVoice[]) {
  utterance.voice = pickVoice(voices, slot, member?.voiceAccent || "General American");
  utterance.pitch = TONE_PITCH[member?.voiceTone || "warm"] ?? 1;
  utterance.rate = PACING_RATE[member?.voicePacing || "measured"] ?? 1;
  utterance.volume = ENERGY_VOLUME[member?.voiceEnergy || "medium"] ?? 0.9;
  if (utterance.voice) utterance.lang = utterance.voice.lang;
}

let activeStop: (() => void) | null = null;

function takeOver(stop: () => void) {
  const previous = activeStop;
  activeStop = stop;
  if (previous && previous !== stop) previous();
}

export function characterSampleLine(member: CastMember, slot: number, lines: DialogueLine[]): string {
  const spoken = lines
    .filter((line) => line.slot === slot && line.text.trim())
    .sort((a, b) => a.startSec - b.startSec || a.sortOrder - b.sortOrder)[0];
  if (spoken) return spoken.text.trim();
  const name = member.name.trim() || "this character";
  return `Hi, I'm ${name}. This is how my locked voice sounds.`;
}

export function cancelActiveSpeech() {
  activeStop?.();
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

export function previewCharacterVoice(member: CastMember, slot: number, sampleText: string, onDone: () => void): { stop: () => void } | null {
  if (!speechAvailable()) return null;
  const synth = window.speechSynthesis;
  const text = sampleText.trim() || characterSampleLine(member, slot, []);
  let stopped = false;
  let finished = false;
  let timer = 0;
  const hadActive = activeStop !== null;
  let stop = () => {};

  const finish = (cancelSpeech: boolean) => {
    if (finished) return;
    finished = true;
    stopped = true;
    window.clearTimeout(timer);
    if (activeStop === stop) activeStop = null;
    if (cancelSpeech) synth.cancel();
    onDone();
  };

  const speak = (voices: SpeechSynthesisVoice[]) => {
    if (stopped) return;
    const utterance = new SpeechSynthesisUtterance(text);
    configureUtterance(utterance, member, slot, voices);
    utterance.onend = () => finish(false);
    utterance.onerror = () => finish(false);
    synth.resume();
    synth.speak(utterance);
  };

  stop = () => finish(true);
  takeOver(stop);

  try {
    const ready = synth.getVoices();
    if (!hadActive && ready.length) speak(ready);
    else {
      void loadVoices().then((voices) => {
        if (stopped) return;
        timer = window.setTimeout(() => speak(voices), hadActive ? 80 : 0);
      });
    }
  } catch {
    finish(true);
    return null;
  }

  return { stop };
}

export function speechAvailable(): boolean {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  return !!synth && typeof synth.speak === "function" && typeof synth.cancel === "function" && typeof synth.getVoices === "function";
}

export function startDialogue(options: {
  lines: DialogueLine[];
  cast: (CastMember | null)[];
  from: number;
  duration: number;
  onTime: (time: number, done: boolean) => void;
}): { stop: () => void } {
  let stopped = false;
  const timers: number[] = [];
  let raf = 0;
  const origin = performance.now() - options.from * 1000;
  const synth = window.speechSynthesis;
  const keepAlive = window.setInterval(() => {
    if (!stopped) synth?.resume();
  }, 4000);

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (activeStop === stop) activeStop = null;
    cancelAnimationFrame(raf);
    timers.forEach((timer) => window.clearTimeout(timer));
    window.clearInterval(keepAlive);
    synth?.cancel();
  };
  takeOver(stop);

  const speak = (line: DialogueLine, voices: SpeechSynthesisVoice[]) => {
    if (stopped || !synth || !line.text.trim()) return;
    const member = options.cast[line.slot - 1];
    const utterance = new SpeechSynthesisUtterance(line.text);
    configureUtterance(utterance, member, line.slot, voices);
    synth.cancel();
    synth.speak(utterance);
  };

  const tick = () => {
    if (stopped) return;
    const time = (performance.now() - origin) / 1000;
    if (time >= options.duration) {
      options.onTime(options.duration, true);
      stop();
      return;
    }
    options.onTime(time, false);
    raf = requestAnimationFrame(tick);
  };

  void loadVoices().then((voices) => {
    if (stopped) return;
    const current = options.lines.find((line) => line.startSec <= options.from && line.endSec > options.from);
    if (current) speak(current, voices);
    for (const line of options.lines) {
      if (line.startSec <= options.from) continue;
      const delay = (line.startSec - options.from) * 1000;
      timers.push(
        window.setTimeout(() => {
          if (!stopped) speak(line, voices);
        }, delay),
      );
    }
  });

  raf = requestAnimationFrame(tick);

  return { stop };
}
