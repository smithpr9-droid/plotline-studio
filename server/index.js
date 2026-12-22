import "./quiet.js";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import multer from "multer";
import {
  attachLibraryToBeat,
  clearMedia,
  createCast,
  createEpisode,
  createSeries,
  deleteCast,
  deleteEpisode,
  deleteLibrary,
  deleteSeries,
  duplicateEpisode,
  getStudio,
  readBeat,
  setMedia,
  updateCast,
  updateEpisode,
  updateLibrary,
  updateSeries,
  uploadDir,
  writeBeatPrompt,
} from "./db.js";
import { generateImageBytes, imageExtension } from "./images.js";
import { seedIfEmpty } from "./seed.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const app = express();
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || "0.0.0.0";

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (_req, file, callback) => {
    const ext = path.extname(file.originalname || "").toLowerCase().slice(0, 8);
    const safe = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm", ".mov"].includes(ext) ? ext : "";
    callback(null, `${crypto.randomUUID()}${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const ok = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/.test(file.mimetype);
    callback(ok ? null : new Error("Use a JPG, PNG, WEBP, GIF, MP4, or WEBM file."), ok);
  },
});

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "plotline" });
});

app.get("/api/studio", (_req, res) => {
  res.json(getStudio());
});

app.post("/api/series", asyncRoute(async (req, res) => {
  const created = createSeries(req.body || {});
  res.status(201).json({ ...created, studio: getStudio() });
}));

app.patch("/api/series/:id", asyncRoute(async (req, res) => {
  updateSeries(req.params.id, req.body || {});
  res.json(getStudio());
}));

app.delete("/api/series/:id", asyncRoute(async (req, res) => {
  deleteSeries(req.params.id);
  res.json(getStudio());
}));

app.post("/api/series/:id/cast", asyncRoute(async (req, res) => {
  const castId = createCast(req.params.id, req.body || {});
  res.status(201).json({ castId, studio: getStudio() });
}));

app.patch("/api/cast/:id", asyncRoute(async (req, res) => {
  updateCast(req.params.id, req.body || {});
  res.json({ ok: true });
}));

app.delete("/api/cast/:id", asyncRoute(async (req, res) => {
  deleteCast(req.params.id);
  res.json(getStudio());
}));

app.post("/api/series/:id/episodes", asyncRoute(async (req, res) => {
  const episodeId = createEpisode(req.params.id, req.body || {});
  res.status(201).json({ episodeId, studio: getStudio() });
}));

app.post("/api/episodes/:id/duplicate", asyncRoute(async (req, res) => {
  const episodeId = duplicateEpisode(req.params.id);
  res.status(201).json({ episodeId, studio: getStudio() });
}));

app.patch("/api/episodes/:id", asyncRoute(async (req, res) => {
  updateEpisode(req.params.id, req.body || {});
  res.json({ ok: true });
}));

app.delete("/api/episodes/:id", asyncRoute(async (req, res) => {
  deleteEpisode(req.params.id);
  res.json(getStudio());
}));

app.post("/api/library/:id", asyncRoute(async (req, res) => {
  if (req.body?.beatId) attachLibraryToBeat(req.params.id, req.body.beatId);
  else updateLibrary(req.params.id, req.body?.caption ?? "");
  res.json(getStudio());
}));

app.delete("/api/library/:id", asyncRoute(async (req, res) => {
  deleteLibrary(req.params.id);
  res.json(getStudio());
}));

app.post("/api/media/clear", asyncRoute(async (req, res) => {
  clearMedia({ kind: req.body?.kind, ownerId: req.body?.ownerId });
  res.json(getStudio());
}));

app.post("/api/beats/:beatId/generate-image", asyncRoute(async (req, res) => {
  const beat = readBeat(req.params.beatId);
  const prompt = String(req.body?.prompt || beat.prompt || "").trim();
  if (typeof req.body?.prompt === "string" && req.body.prompt.trim()) writeBeatPrompt(beat.id, req.body.prompt.trim());
  const bytes = await generateImageBytes(prompt);
  const filename = `${crypto.randomUUID()}${imageExtension(bytes)}`;
  const full = path.join(uploadDir, filename);
  fs.writeFileSync(full, bytes);
  try {
    setMedia({ kind: "beat", ownerId: beat.id, url: `/uploads/${filename}` });
  } catch (error) {
    fs.rmSync(full, { force: true });
    throw error;
  }
  res.status(201).json({ url: `/uploads/${filename}`, beatId: beat.id, studio: getStudio() });
}));

app.post(
  "/api/upload",
  upload.single("file"),
  asyncRoute(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: "Choose a file first." });
      return;
    }
    const kind = req.body.kind;
    const ownerId = req.body.ownerId;
    const url = `/uploads/${req.file.filename}`;
    const imageKinds = new Set(["portrait", "beat", "library"]);
    if (imageKinds.has(kind) && !req.file.mimetype.startsWith("image/")) {
      fs.rmSync(req.file.path, { force: true });
      res.status(400).json({ error: "That slot needs an image." });
      return;
    }
    if (kind === "clip" && !req.file.mimetype.startsWith("video/")) {
      fs.rmSync(req.file.path, { force: true });
      res.status(400).json({ error: "That slot needs a video." });
      return;
    }
    try {
      const libraryId = setMedia({ kind, ownerId, url });
      res.status(201).json({ url, libraryId: libraryId || null, studio: getStudio() });
    } catch (error) {
      fs.rmSync(req.file.path, { force: true });
      throw error;
    }
  }),
);

app.use("/uploads", express.static(uploadDir, { fallthrough: false, maxAge: "1h" }));

if (process.env.NODE_ENV === "production") {
  const dist = path.join(root, "dist");
  app.use(express.static(dist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
    res.sendFile(path.join(dist, "index.html"));
  });
}

app.use((error, _req, res, _next) => {
  const status = error.status || (error.code === "LIMIT_FILE_SIZE" ? 400 : 500);
  if (status >= 500) console.error(error);
  const message = status >= 500 ? "The studio could not save that change." : error.message;
  res.status(status).json({ error: message });
});

seedIfEmpty();

app.listen(port, host, () => {
  console.log(`Plotline API listening on http://${host}:${port}`);
});
