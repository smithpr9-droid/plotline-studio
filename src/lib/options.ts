import type { Checklist } from "../types";

export const TONES = ["commanding", "warm", "icy", "breathy", "velvet", "trembling", "bright"];
export const ACCENTS = [
  "General American",
  "British RP",
  "Southern American",
  "Nigerian",
  "Jamaican",
  "Irish",
  "French",
  "Korean",
  "Mexican Spanish",
  "Mid-Atlantic",
];
export const ENERGIES = ["low", "medium", "high"];
export const PACINGS = ["slow", "measured", "brisk", "urgent"];

export const CHECKS: { key: keyof Checklist; label: string }[] = [
  { key: "face", label: "Face matches the locked portrait" },
  { key: "wardrobe", label: "Wardrobe matches the lock" },
  { key: "hair", label: "Hairstyle matches the lock" },
  { key: "lighting", label: "Lighting and color grade match" },
  { key: "props", label: "Props match the beat" },
];

export const SFX = ["dramatic sting", "door slam", "gasp", "rain", "glass clink", "footsteps", "heartbeat", "music swell", "silence", "envelope paper"];

export const TABS = [
  { id: "cast", label: "1. Cast Lock" },
  { id: "stage", label: "2. Main Stage" },
  { id: "scenes", label: "3. Scene Images" },
  { id: "voice", label: "4. Voice & SFX" },
  { id: "clips", label: "5. Video Clips" },
  { id: "export", label: "6. Export" },
] as const;
