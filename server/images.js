const MISSING_KEY =
  "Add an AI image API key (OPENAI_API_KEY, XAI_API_KEY, GEMINI_API_KEY, or REPLICATE_API_TOKEN) in Render Environment settings to enable live Generate Image.";

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function provider() {
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.XAI_API_KEY) return "xai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.REPLICATE_API_TOKEN) return "replicate";
  return null;
}

async function readJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text.slice(0, 180) };
  }
}

function decodeBase64(value) {
  return Buffer.from(String(value || ""), "base64");
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw fail(502, "The image service returned a picture Plotline could not download.");
  return Buffer.from(await response.arrayBuffer());
}

function imageFromPayload(payload) {
  const item = payload?.data?.[0] || payload?.images?.[0] || null;
  if (item?.b64_json) return decodeBase64(item.b64_json);
  if (item?.base64) return decodeBase64(item.base64);
  return null;
}

async function openaiImage(prompt) {
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "gpt-image-1", prompt, size: "1024x1536", n: 1 }),
    signal: AbortSignal.timeout(120000),
  });
  const payload = await readJson(response);
  if (!response.ok) throw fail(502, payload?.error?.message || "OpenAI could not generate that image.");
  const bytes = imageFromPayload(payload);
  if (bytes?.length) return bytes;
  if (payload?.data?.[0]?.url) return download(payload.data[0].url);
  throw fail(502, "OpenAI did not return an image.");
}

async function xaiImage(prompt) {
  const response = await fetch("https://api.x.ai/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.XAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "grok-2-image", prompt, n: 1, response_format: "b64_json" }),
    signal: AbortSignal.timeout(120000),
  });
  const payload = await readJson(response);
  if (!response.ok) throw fail(502, payload?.error?.message || payload?.error || "xAI could not generate that image.");
  const bytes = imageFromPayload(payload);
  if (bytes?.length) return bytes;
  if (payload?.data?.[0]?.url) return download(payload.data[0].url);
  throw fail(502, "xAI did not return an image.");
}

async function geminiImage(prompt) {
  const key = encodeURIComponent(process.env.GEMINI_API_KEY);
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: "9:16" },
      }),
      signal: AbortSignal.timeout(120000),
    },
  );
  const payload = await readJson(response);
  if (!response.ok) throw fail(502, payload?.error?.message || "Gemini could not generate that image.");
  const encoded = payload?.predictions?.[0]?.bytesBase64Encoded;
  if (!encoded) throw fail(502, "Gemini did not return an image.");
  return decodeBase64(encoded);
}

async function replicateImage(prompt) {
  const headers = {
    Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}`,
    "Content-Type": "application/json",
    Prefer: "wait=60",
  };
  const start = await fetch("https://api.replicate.com/v1/models/black-forest-labs/flux-1.1-pro/predictions", {
    method: "POST",
    headers,
    body: JSON.stringify({ input: { prompt, aspect_ratio: "9:16" } }),
    signal: AbortSignal.timeout(120000),
  });
  let prediction = await readJson(start);
  if (!start.ok) throw fail(502, prediction?.detail || prediction?.error || "Replicate could not generate that image.");
  const deadline = Date.now() + 90000;
  while (prediction.status === "starting" || prediction.status === "processing") {
    if (Date.now() > deadline) throw fail(504, "Replicate took too long to finish that image.");
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const poll = await fetch(prediction.urls.get, {
      headers: { Authorization: `Bearer ${process.env.REPLICATE_API_TOKEN}` },
      signal: AbortSignal.timeout(30000),
    });
    prediction = await readJson(poll);
  }
  if (prediction.status !== "succeeded") throw fail(502, prediction?.error || "Replicate could not generate that image.");
  const output = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!output) throw fail(502, "Replicate did not return an image.");
  if (String(output).startsWith("http")) return download(output);
  return decodeBase64(String(output).replace(/^data:image\/\w+;base64,/, ""));
}

export function missingImageKeyMessage() {
  return MISSING_KEY;
}

export async function generateImageBytes(prompt) {
  const chosen = provider();
  if (!chosen) throw fail(400, MISSING_KEY);
  const clean = String(prompt || "").trim().slice(0, 3500);
  if (!clean) throw fail(400, "Write a prompt before generating the image.");
  if (chosen === "openai") return openaiImage(clean);
  if (chosen === "xai") return xaiImage(clean);
  if (chosen === "gemini") return geminiImage(clean);
  return replicateImage(clean);
}

export function imageExtension(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50) return ".png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return ".jpg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF") return ".webp";
  return ".png";
}
