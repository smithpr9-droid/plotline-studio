export type TabId = "cast" | "stage" | "scenes" | "voice" | "clips" | "export";

export type Checklist = {
  face: boolean;
  wardrobe: boolean;
  hair: boolean;
  lighting: boolean;
  props: boolean;
};

export type Locks = {
  seriesName: boolean;
  theme: boolean;
  episodeTitle: boolean;
  story: boolean;
  hook: boolean;
  twist: boolean;
  cliffhanger: boolean;
};

export type CastMember = {
  id: string;
  seriesId: string;
  name: string;
  handle: string;
  handleEdited: boolean;
  portraitUrl: string | null;
  wardrobe: string;
  hairstyle: string;
  visualDetails: string;
  voiceTone: string;
  voiceAccent: string;
  voiceEnergy: string;
  voicePacing: string;
  locked: boolean;
  sortOrder: number;
};

export type Beat = {
  id: string;
  episodeId: string;
  key: string;
  label: string;
  timeRange: string;
  sortOrder: number;
  prompt: string;
  promptEdited: boolean;
  imageUrl: string | null;
  checklist: Checklist;
};

export type DialogueLine = {
  id: string;
  episodeId: string;
  sortOrder: number;
  startSec: number;
  endSec: number;
  slot: number;
  text: string;
  emotion: string;
  dialectNote: string;
  sfx: string;
};

export type Clip = {
  id: string;
  episodeId: string;
  sortOrder: number;
  startSec: number;
  endSec: number;
  beatKey: string;
  motionPrompt: string;
  motionEdited: boolean;
  videoUrl: string | null;
};

export type Episode = {
  id: string;
  seriesId: string;
  number: number;
  title: string;
  story: string;
  hook: string;
  twist: string;
  cliffhanger: string;
  locks: Locks;
  assignedIds: (string | null)[];
  scriptCustom: boolean;
  clipsCustom: boolean;
  createdAt: string;
  updatedAt: string;
  beats: Beat[];
  lines: DialogueLine[];
  clips: Clip[];
};

export type LibraryItem = {
  id: string;
  seriesId: string;
  url: string;
  caption: string;
  createdAt: string;
};

export type Series = {
  id: string;
  name: string;
  title: string;
  theme: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  cast: CastMember[];
  episodes: Episode[];
  library: LibraryItem[];
};

export type StudioData = { series: Series[] };

export type Route =
  | { view: "home" }
  | { view: "workspace"; seriesId: string; episodeId: string; tab: TabId };

export type ConfirmModal = {
  type: "confirm";
  title: string;
  body: string;
  confirm: string;
  danger?: boolean;
  action: () => Promise<void> | void;
};

export type ModalState = { type: "new-series" } | ConfirmModal | null;
