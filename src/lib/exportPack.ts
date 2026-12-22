import type { Episode, Series } from "../types";
import { fmt, lineLabel, slugifyFile, slotsFor } from "./format";
import { CHECKS } from "./options";

export function buildPack(series: Series, episode: Episode): { markdown: string; json: string; base: string } {
  const slots = slotsFor(series, episode);
  const cast = slots.map((member, index) => ({
    slot: index + 1,
    handle: member?.handle || `@0${index + 1}`,
    name: member?.name || "",
    locked: !!member?.locked,
    portrait: member?.portraitUrl || null,
    wardrobe: member?.wardrobe || "",
    hairstyle: member?.hairstyle || "",
    visualDetails: member?.visualDetails || "",
    voice: member
      ? {
          tone: member.voiceTone,
          accent: member.voiceAccent,
          energy: member.voiceEnergy,
          pacing: member.voicePacing,
        }
      : null,
  }));

  const beats = [
    { key: "seriesName", label: "Series Name", text: series.title, locked: episode.locks.seriesName },
    { key: "theme", label: "Theme", text: series.theme, locked: episode.locks.theme },
    { key: "episodeTitle", label: "Episode Title", text: `Ep. ${episode.number}: ${episode.title}`, locked: episode.locks.episodeTitle },
    { key: "story", label: "Story", text: episode.story, locked: episode.locks.story },
    { key: "hook", label: "Hook (0–3s)", text: episode.hook, locked: episode.locks.hook },
    { key: "twist", label: "Plot Twist (15s)", text: episode.twist, locked: episode.locks.twist },
    { key: "cliffhanger", label: "Cliffhanger (27–30s)", text: episode.cliffhanger, locked: episode.locks.cliffhanger },
  ];

  const script = [...episode.lines]
    .sort((a, b) => a.startSec - b.startSec)
    .map((line) => ({
      time: `${fmt(line.startSec)}–${fmt(line.endSec)}`,
      handle: slots[line.slot - 1]?.handle || `@0${line.slot}`,
      speaker: slots[line.slot - 1]?.name || `Slot ${line.slot}`,
      text: line.text,
      emotion: line.emotion,
      dialectNote: line.dialectNote,
      sfx: line.sfx,
      spoken: lineLabel(line, slots),
    }));

  const images = [...episode.beats]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((beat) => ({
      key: beat.key,
      label: beat.label,
      timeRange: beat.timeRange,
      prompt: beat.prompt,
      image: beat.imageUrl,
      checklist: CHECKS.map((item) => ({ item: item.label, done: !!beat.checklist[item.key] })),
    }));

  const motion = [...episode.clips]
    .sort((a, b) => a.startSec - b.startSec)
    .map((clip) => {
      const beat = episode.beats.find((item) => item.key === clip.beatKey);
      return {
        time: `${fmt(clip.startSec)}–${fmt(clip.endSec)}`,
        seconds: Math.max(0, clip.endSec - clip.startSec),
        beat: beat?.label || clip.beatKey,
        motionPrompt: clip.motionPrompt,
        sceneImage: beat?.imageUrl || null,
        video: clip.videoUrl,
      };
    });

  const doc = {
    format: "plotline-episode-pack",
    project: series.name,
    sample: series.isSample,
    series: { title: series.title, theme: series.theme },
    episode: { number: episode.number, title: episode.title },
    cast,
    mainStage: beats,
    script,
    imagePrompts: images,
    videoClips: motion,
  };

  const markdown = [
    `# ${series.title} — Episode ${episode.number}: ${episode.title}`,
    "",
    `Project: ${series.name}${series.isSample ? " (demo)" : ""}`,
    `Theme: ${series.theme}`,
    "",
    "## Series Bible",
    "",
    ...beats.map((beat) => `- **${beat.label}**${beat.locked ? " _(locked)_" : ""}: ${beat.text.replace(/\n/g, " ")}`),
    "",
    "## Locked Cast",
    "",
    ...cast.map((member) =>
      [
        `### ${member.handle}${member.name ? ` — ${member.name}` : ""}`,
        member.locked ? "Voice and look: locked." : "Voice and look: unlocked.",
        member.wardrobe ? `- Wardrobe: ${member.wardrobe}` : "",
        member.hairstyle ? `- Hairstyle: ${member.hairstyle}` : "",
        member.visualDetails ? `- Visual details: ${member.visualDetails}` : "",
        member.voice ? `- Voice: ${member.voice.tone}, ${member.voice.accent}, ${member.voice.energy} energy, ${member.voice.pacing} pacing.` : "",
        "",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
    "## Timed Script",
    "",
    ...script.map((line) => `- \`${line.time}\` **${line.speaker}** (${line.handle}): ${line.text}${line.emotion ? ` _[${line.emotion}]_` : ""}${line.sfx ? ` — SFX: ${line.sfx}` : ""}${line.dialectNote ? ` — ${line.dialectNote}` : ""}`),
    "",
    "## Image Prompts",
    "",
    ...images.flatMap((beat) => [
      `### ${beat.label} (${beat.timeRange})`,
      "",
      beat.prompt,
      "",
      beat.image ? `Attached still: ${beat.image}` : "Attached still: none yet.",
      "",
      ...beat.checklist.map((item) => `- [${item.done ? "x" : " "}] ${item.item}`),
      "",
    ]),
    "## Video Motion Prompts",
    "",
    ...motion.map((clip) => [`### ${clip.beat} · ${clip.time} (${clip.seconds}s)`, "", clip.motionPrompt, ""].join("\n")),
    "---",
    "Packaged in Plotline for a 9:16, about-30-second micro-drama.",
    "",
  ].join("\n");

  const base = slugifyFile(`${series.title}-ep-${episode.number}-${episode.title}`);
  return { markdown, json: JSON.stringify(doc, null, 2), base };
}
