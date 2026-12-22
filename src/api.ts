import type { Series, StudioData } from "./types";

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.error || "The studio could not complete that request.");
  }
  return data as T;
}

function json(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export const api = {
  studio: () => send<StudioData>("/api/studio"),
  createSeries: (body: {
    name: string;
    title?: string;
    theme?: string;
    premise?: string;
    episodeNumber?: number;
    episodeTitle?: string;
    story?: string;
    hook?: string;
    twist?: string;
    cliffhanger?: string;
    cast?: Array<{
      name: string;
      look?: string;
      wardrobe?: string;
      hairstyle?: string;
      visualDetails?: string;
      voiceTone?: string;
      voiceAccent?: string;
      voiceEnergy?: string;
      voicePacing?: string;
      locked?: boolean;
    }>;
  }) => send<{ seriesId: string; episodeId: string; studio: StudioData }>("/api/series", json(body)),
  generateBeatImage: (beatId: string, prompt: string) =>
    send<{ url: string; beatId: string; studio: StudioData }>(`/api/beats/${beatId}/generate-image`, json({ prompt })),
  updateSeries: (id: string, body: Partial<Pick<Series, "name" | "title" | "theme">>) =>
    send<StudioData>(`/api/series/${id}`, { ...json(body), method: "PATCH" }),
  deleteSeries: (id: string) => send<StudioData>(`/api/series/${id}`, { method: "DELETE" }),
  createCast: (seriesId: string, body: { name?: string; episodeId?: string; slot?: number }) =>
    send<{ castId: string; studio: StudioData }>(`/api/series/${seriesId}/cast`, json(body)),
  updateCast: (id: string, body: Record<string, unknown>) =>
    send<{ ok: boolean }>(`/api/cast/${id}`, { ...json(body), method: "PATCH" }),
  deleteCast: (id: string) => send<StudioData>(`/api/cast/${id}`, { method: "DELETE" }),
  createEpisode: (seriesId: string, body: { number?: number; title?: string } = {}) =>
    send<{ episodeId: string; studio: StudioData }>(`/api/series/${seriesId}/episodes`, json(body)),
  duplicateEpisode: (id: string) =>
    send<{ episodeId: string; studio: StudioData }>(`/api/episodes/${id}/duplicate`, json({})),
  updateEpisode: (id: string, body: Record<string, unknown>) =>
    send<{ ok: boolean }>(`/api/episodes/${id}`, { ...json(body), method: "PATCH" }),
  deleteEpisode: (id: string) => send<StudioData>(`/api/episodes/${id}`, { method: "DELETE" }),
  updateLibrary: (id: string, body: { caption?: string; beatId?: string }) =>
    send<StudioData>(`/api/library/${id}`, json(body)),
  deleteLibrary: (id: string) => send<StudioData>(`/api/library/${id}`, { method: "DELETE" }),
  clearMedia: (kind: string, ownerId: string) => send<StudioData>("/api/media/clear", json({ kind, ownerId })),
  upload: async (kind: string, ownerId: string, file: File) => {
    const form = new FormData();
    form.set("kind", kind);
    form.set("ownerId", ownerId);
    form.set("file", file);
    return send<{ url: string; libraryId: string | null; studio: StudioData }>("/api/upload", { method: "POST", body: form });
  },
};
